-- 003: mutual matching. Like or skip founders in Discover; a match happens only when both like each other.
-- A match is a reply connection, not a follow: within 7 days each replies to the other's latest post on X
-- and submits the link. Points come only from verified replies (the normal reply flow). Following is never rewarded.
-- Safe to run more than once. Run after 002_rest.sql.

create table if not exists swipes (
  from_member uuid not null references members(id) on delete cascade,
  to_member uuid not null references members(id) on delete cascade,
  liked boolean not null,
  created_at timestamptz not null default now(),
  primary key (from_member, to_member),
  check (from_member <> to_member)
);
create index if not exists swipes_to_idx on swipes (to_member) where liked;

-- One row per pair. member_a is always the smaller uuid, so a pair can only exist once.
create table if not exists matches (
  id uuid primary key default gen_random_uuid(),
  member_a uuid not null references members(id) on delete cascade,
  member_b uuid not null references members(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now(),
  unique (member_a, member_b),
  check (member_a < member_b)
);
create index if not exists matches_a_idx on matches (member_a, created_at desc);
create index if not exists matches_b_idx on matches (member_b, created_at desc);

alter table swipes enable row level security;
alter table matches enable row level security;

-- Record a like or skip. Returns the match id when this like completes a mutual like, otherwise null.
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

  insert into swipes (from_member, to_member, liked) values (p_from, p_to, p_like)
    on conflict (from_member, to_member) do update set liked = excluded.liked, created_at = now();

  if not p_like then
    return null;
  end if;
  if not exists (select 1 from swipes where from_member = p_to and to_member = p_from and liked) then
    return null;
  end if;

  insert into matches (member_a, member_b) values (a, b)
    on conflict (member_a, member_b) do nothing
    returning id into mid;
  return mid; -- null if the pair had already matched before
end $$;

revoke execute on function swipe(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function swipe(uuid, uuid, boolean) to service_role;
