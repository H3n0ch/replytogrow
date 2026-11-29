-- MVP: swipe, match, share. Run in the Supabase SQL editor after 008_manual_follow.sql.
-- Safe to run more than once. Keeps all existing data.
--
-- Adapted to the existing schema instead of creating duplicate tables:
--   members        existing table; keeps handle / name (no x_handle / x_name rename), gains paid, paid_at,
--                  withdrawal_waiver_at, last_active_at
--   likes + skips  existing swipes table (liked = true is a like, liked = false is a skip)
--   matches        existing matches table (one row per pair, written by swipe())
--   shares         existing posts table, plus an optional note
--
-- The app signs members in with its own X OAuth and a signed cookie, not Supabase Auth, so there is no
-- auth.uid(). Every function takes the member id and can only be executed with the service role key
-- (server side). RLS stays on with no policies: the anon and authenticated keys can read and write nothing,
-- which is also why a client can never set members.paid.

-- ---------------------------------------------------------------------------------------------------
-- members
-- ---------------------------------------------------------------------------------------------------
alter table members add column if not exists paid boolean not null default false;
alter table members add column if not exists paid_at timestamptz;
alter table members add column if not exists withdrawal_waiver_at timestamptz;
alter table members add column if not exists last_active_at timestamptz;

-- Everyone who already has access (paid by webhook, approved by hand, or the host) stays in.
update members m
set paid = true,
    paid_at = coalesce(
      (select min(p.created_at) from payments p where p.member_id = m.id and p.refunded_at is null),
      m.created_at
    )
where m.status = 'active' and not m.paid and m.paid_at is null;

update members set last_active_at = coalesce(last_login_at, created_at) where last_active_at is null;
alter table members alter column last_active_at set default now();

-- The niche list is shorter now and two names changed case. Keep old picks comparable with new ones.
update members
set niches = array_replace(array_replace(niches, 'Indie Hacking', 'Indie hacking'), 'Dev Tools', 'Dev tools')
where niches && array['Indie Hacking', 'Dev Tools'];

create index if not exists members_paid_idx on members (paid_at desc) where paid;

-- Belt and braces on top of RLS: the browser keys may never write members.
revoke insert, update, delete on members from anon, authenticated;

-- ---------------------------------------------------------------------------------------------------
-- shares (posts)
-- ---------------------------------------------------------------------------------------------------
alter table posts add column if not exists note text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'posts_note_length') then
    alter table posts add constraint posts_note_length check (note is null or char_length(note) <= 140);
  end if;
end $$;

create index if not exists posts_member_created_idx on posts (member_id, created_at desc);
create index if not exists posts_created_idx on posts (created_at desc);

-- ---------------------------------------------------------------------------------------------------
-- Nothing checks, counts or rewards replies any more.
-- The old tables (replies, point_events, daily_caps, members.points) are left in place so no data is lost;
-- the app no longer reads or writes them.
-- ---------------------------------------------------------------------------------------------------
drop function if exists approve_reply(uuid);
drop function if exists adjust_points(uuid, int, text);

-- ---------------------------------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------------------------------

-- The members someone matched with: their network.
create or replace function network_ids(p_member uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select case when member_a = p_member then member_b else member_a end
  from matches
  where member_a = p_member or member_b = p_member;
$$;

-- Like or skip. Returns the match id when this like completes a mutual like, otherwise null.
-- Same as 006, plus: only paying members can swipe, and only on paying members.
create or replace function swipe(p_from uuid, p_to uuid, p_like boolean) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  a uuid := least(p_from, p_to);
  b uuid := greatest(p_from, p_to);
  mid uuid;
begin
  if p_from = p_to then
    return null;
  end if;
  if not exists (select 1 from members where id = p_from and paid and status = 'active') then
    raise exception 'Not a member';
  end if;
  if not exists (select 1 from members where id = p_to and paid and status = 'active') then
    raise exception 'This founder is no longer available';
  end if;

  insert into swipes (from_member, to_member, liked) values (p_from, p_to, p_like)
    on conflict (from_member, to_member) do update set liked = excluded.liked, created_at = now();
  update members set last_active_at = now() where id = p_from;

  if not p_like then
    return null;
  end if;
  if not exists (select 1 from swipes where from_member = p_to and to_member = p_from and liked) then
    return null;
  end if;

  insert into matches (member_a, member_b, initiator) values (a, b, p_to)
    on conflict (member_a, member_b) do nothing
    returning id into mid;
  return mid; -- null if the pair had already matched before
end $$;

-- Share one of your own X posts with your network. One per 24 hours.
create or replace function share_post(p_member uuid, p_url text, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare h text; sid uuid; pid text;
begin
  select handle into h from members where id = p_member and paid and status = 'active';
  if h is null then raise exception 'Not a member'; end if;

  p_url := split_part(trim(p_url), '?', 1);
  if p_url !~* ('^https://(www\.)?(x|twitter)\.com/' || h || '/status/[0-9]+$') then
    raise exception 'You can only share your own posts';
  end if;

  p_note := nullif(trim(p_note), '');
  if char_length(p_note) > 140 then
    raise exception 'Keep the note under 140 characters';
  end if;

  if exists (select 1 from posts where member_id = p_member
             and created_at > now() - interval '24 hours') then
    raise exception 'One share per day. Come back tomorrow.';
  end if;

  pid := substring(p_url from '/status/([0-9]+)');
  if exists (select 1 from posts where x_post_id = pid) then
    raise exception 'This post was already shared';
  end if;
  -- One canonical form, whatever was pasted (twitter.com, www, upper case).
  p_url := 'https://x.com/' || h || '/status/' || pid;

  insert into posts (member_id, url, x_post_id, note, posted_at)
  values (p_member, p_url, pid, p_note, now())
  returning id into sid;

  update members set last_active_at = now() where id = p_member;
  return sid;
end $$;

-- Posts shared by my network. With fewer than 5 matches, posts from my niches are mixed in.
create or replace function my_feed(p_member uuid)
returns table (share_id uuid, post_url text, note text, created_at timestamptz,
               handle text, name text, avatar_url text, from_network boolean)
language sql stable security definer set search_path = public as $$
  with me as (select niches from members where id = p_member and paid and status = 'active'),
  net as (select network_ids(p_member) as match_id),
  small as (select count(*) < 5 as yes from net)
  select s.id, s.url, s.note, s.created_at, m.handle, coalesce(m.display_name, m.name), m.avatar_url,
         s.member_id in (select match_id from net)
  from posts s
  join members m on m.id = s.member_id
  where exists (select 1 from me)
    and not s.hidden
    and m.paid and m.status = 'active'
    and s.member_id <> p_member
    and (s.member_id in (select match_id from net)
         or ((select yes from small) and m.niches && (select niches from me)))
  order by s.created_at desc
  limit 50;
$$;

-- Who to swipe on next: people who liked me first, then my niches, then recently active.
create or replace function swipe_deck(p_member uuid)
returns table (id uuid, handle text, name text, avatar_url text, bio text,
               niches text[], shared_niches text[], liked_me boolean)
language sql stable security definer set search_path = public as $$
  with me as (select niches from members where id = p_member and paid and status = 'active')
  select m.id, m.handle, coalesce(m.display_name, m.name), m.avatar_url, coalesce(m.bio, m.one_liner), m.niches,
         array(select unnest(m.niches) intersect select unnest((select niches from me))),
         exists (select 1 from swipes l where l.from_member = m.id and l.to_member = p_member and l.liked)
  from members m
  where exists (select 1 from me)
    and m.paid and m.status = 'active'
    and m.id <> p_member
    and not exists (select 1 from swipes s where s.from_member = p_member and s.to_member = m.id)
  order by
    exists (select 1 from swipes l where l.from_member = m.id and l.to_member = p_member and l.liked) desc,
    (m.niches && (select niches from me)) desc,
    m.last_active_at desc nulls last
  limit 30;
$$;

create or replace function my_network_count(p_member uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from network_ids(p_member);
$$;

-- "{count} founders in {niche} are waiting" on the pay step.
create or replace function niche_preview(p_niche text)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'count', (select count(*) from members where paid and status = 'active' and p_niche = any(niches)),
    'avatars', coalesce((select json_agg(avatar_url) from (
       select avatar_url from members
       where paid and status = 'active' and p_niche = any(niches) and avatar_url is not null
       order by last_active_at desc nulls last limit 8) t), '[]'::json)
  );
$$;

-- Landing page proof bar and the price tier (the first 56 members join free; the app derives the
-- spots left from lib/pricing.ts, so spots_left here is only a fallback).
create or replace function public_stats() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'members', (select count(*) from members where paid),
    'this_week', (select count(*) from members where paid and paid_at > now() - interval '7 days'),
    'spots_left', greatest(0, 56 -(select count(*) from members where paid)),
    'avatars', coalesce((select json_agg(avatar_url) from (
       select avatar_url from members
       where paid and status = 'active' and avatar_url is not null
       order by paid_at desc limit 12) t), '[]'::json)
  );
$$;

-- Server only. The browser keys cannot call any of these.
revoke execute on function network_ids(uuid) from public, anon, authenticated;
revoke execute on function swipe(uuid, uuid, boolean) from public, anon, authenticated;
revoke execute on function share_post(uuid, text, text) from public, anon, authenticated;
revoke execute on function my_feed(uuid) from public, anon, authenticated;
revoke execute on function swipe_deck(uuid) from public, anon, authenticated;
revoke execute on function my_network_count(uuid) from public, anon, authenticated;
revoke execute on function niche_preview(text) from public, anon, authenticated;
revoke execute on function public_stats() from public, anon, authenticated;

grant execute on function network_ids(uuid) to service_role;
grant execute on function swipe(uuid, uuid, boolean) to service_role;
grant execute on function share_post(uuid, text, text) to service_role;
grant execute on function my_feed(uuid) to service_role;
grant execute on function swipe_deck(uuid) to service_role;
grant execute on function my_network_count(uuid) to service_role;
grant execute on function niche_preview(text) to service_role;
grant execute on function public_stats() to service_role;
