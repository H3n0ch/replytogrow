-- Reply credits + saved X tokens. Run in the Supabase SQL editor after 20261129_mvp.sql.
-- Safe to run more than once. Keeps all existing data.
--
-- Give 2 replies, get 1 post:
--   members.credits         posts a member can share now (everyone starts with 1)
--   members.reply_progress  verified replies toward the next credit (0 or 1)
--   posts.reply_count       verified replies a shared post has received; the reply queue shows the lowest first
--   replies                 the old table again, one row per credited reply (x_reply_id is unique)
--
-- member_x_tokens keeps each member's X OAuth tokens, encrypted by the app (AES-256-GCM, X_TOKEN_KEY).
-- The database never sees them in plain text.

-- ---------------------------------------------------------------------------------------------------
-- Tables and columns
-- ---------------------------------------------------------------------------------------------------
create table if not exists member_x_tokens (
  member_id uuid primary key references members(id) on delete cascade,
  access_token_enc text not null,
  refresh_token_enc text,
  expires_at timestamptz not null,
  last_x_fetch_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table member_x_tokens enable row level security;
revoke all on member_x_tokens from anon, authenticated;

alter table members add column if not exists credits int not null default 1;
alter table members add column if not exists reply_progress int not null default 0;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'members_credits_nonneg') then
    alter table members add constraint members_credits_nonneg check (credits >= 0);
  end if;
end $$;

alter table posts add column if not exists reply_count int not null default 0;
create index if not exists posts_queue_idx on posts (reply_count, created_at) where not hidden;
create index if not exists replies_target_idx on replies (target_post_id, member_id);

-- ---------------------------------------------------------------------------------------------------
-- Share a post: costs 1 credit (the host posts for free). Replaces the 24 hour rule.
-- ---------------------------------------------------------------------------------------------------
create or replace function share_post(p_member uuid, p_url text, p_note text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare h text; host boolean; c int; sid uuid; pid text;
begin
  select handle, is_host, credits into h, host, c
  from members where id = p_member and paid and status = 'active'
  for update;
  if h is null then raise exception 'Not a member'; end if;

  p_url := split_part(trim(p_url), '?', 1);
  if p_url !~* ('^https://(www\.)?(x|twitter)\.com/' || h || '/status/[0-9]+$') then
    raise exception 'You can only share your own posts';
  end if;

  p_note := nullif(trim(p_note), '');
  if char_length(p_note) > 140 then
    raise exception 'Keep the note under 140 characters';
  end if;

  pid := substring(p_url from '/status/([0-9]+)');
  if exists (select 1 from posts where x_post_id = pid) then
    raise exception 'This post was already shared';
  end if;

  if not host and c < 1 then
    raise exception 'Reply to 2 posts to earn your next post.';
  end if;

  p_url := 'https://x.com/' || h || '/status/' || pid;
  insert into posts (member_id, url, x_post_id, note, posted_at)
  values (p_member, p_url, pid, p_note, now())
  returning id into sid;

  update members
  set credits = case when host then credits else credits - 1 end,
      last_active_at = now()
  where id = p_member;
  return sid;
end $$;

-- ---------------------------------------------------------------------------------------------------
-- Credit one verified reply. The app has already checked on X that p_member wrote it, that it replies to
-- p_target_x_post_id and that it is long enough. Returns false when it does not count (already credited,
-- not a queue post, own post, already replied to that post).
-- ---------------------------------------------------------------------------------------------------
create or replace function credit_reply(p_member uuid, p_x_reply_id text, p_url text,
                                        p_target_x_post_id text, p_text text)
returns boolean language plpgsql security definer set search_path = public as $$
declare t posts%rowtype;
begin
  perform 1 from members where id = p_member and paid and status = 'active' for update;
  if not found then raise exception 'Not a member'; end if;

  select p.* into t from posts p join members m on m.id = p.member_id
  where p.x_post_id = p_target_x_post_id and not p.hidden and m.paid and m.status = 'active';
  if t.id is null or t.member_id = p_member then return false; end if;
  -- One credited reply per post per member.
  if exists (select 1 from replies where member_id = p_member and target_post_id = t.id and status = 'approved') then
    return false;
  end if;

  insert into replies (member_id, x_reply_id, url, target_post_id, target_member_id, text, status, verified_at)
  values (p_member, p_x_reply_id, p_url, t.id, t.member_id, p_text, 'approved', now())
  on conflict (x_reply_id) do nothing;
  if not found then return false; end if;

  update posts set reply_count = reply_count + 1 where id = t.id;
  update members
  set credits = credits + (reply_progress + 1) / 2,
      reply_progress = (reply_progress + 1) % 2,
      last_active_at = now()
  where id = p_member;
  return true;
end $$;

-- ---------------------------------------------------------------------------------------------------
-- Posts that need replies: fewest replies first, then oldest. Network and niche posts win ties.
-- ---------------------------------------------------------------------------------------------------
create or replace function reply_queue(p_member uuid)
returns table (share_id uuid, post_url text, x_post_id text, note text, created_at timestamptz,
               handle text, name text, avatar_url text, reply_count int, from_network boolean)
language sql stable security definer set search_path = public as $$
  with me as (select niches from members where id = p_member and paid and status = 'active'),
  net as (select network_ids(p_member) as match_id)
  select s.id, s.url, s.x_post_id, s.note, s.created_at, m.handle, coalesce(m.display_name, m.name), m.avatar_url,
         s.reply_count, s.member_id in (select match_id from net)
  from posts s
  join members m on m.id = s.member_id
  where exists (select 1 from me)
    and not s.hidden
    and m.paid and m.status = 'active'
    and s.member_id <> p_member
    and s.created_at > now() - interval '7 days'
    and not exists (select 1 from replies r
                    where r.member_id = p_member and r.target_post_id = s.id and r.status = 'approved')
  order by s.reply_count asc,
           (s.member_id in (select match_id from net) or m.niches && (select niches from me)) desc,
           s.created_at asc
  limit 20;
$$;

-- Server only.
revoke execute on function share_post(uuid, text, text) from public, anon, authenticated;
revoke execute on function credit_reply(uuid, text, text, text, text) from public, anon, authenticated;
revoke execute on function reply_queue(uuid) from public, anon, authenticated;
grant execute on function share_post(uuid, text, text) to service_role;
grant execute on function credit_reply(uuid, text, text, text, text) to service_role;
grant execute on function reply_queue(uuid) to service_role;
