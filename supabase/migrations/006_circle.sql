-- 006: follow in order + circle notifications.
-- The member who liked first (initiator) follows first; the other follows back. When both follows are
-- confirmed the match is complete and both are in each other's circle. Sharing a new post notifies the circle.
-- Safe to run more than once. Run after 005_match_follows.sql.

alter table matches add column if not exists initiator uuid references members(id) on delete cascade;

-- Backfill: the member whose like is older started the match.
update matches m
set initiator = case when sa.created_at <= sb.created_at then m.member_a else m.member_b end
from swipes sa, swipes sb
where m.initiator is null
  and sa.from_member = m.member_a and sa.to_member = m.member_b
  and sb.from_member = m.member_b and sb.to_member = m.member_a;

-- Same as 003, plus: the new match records who liked first (p_to, whose like already existed).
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

  insert into matches (member_a, member_b, initiator) values (a, b, p_to)
    on conflict (member_a, member_b) do nothing
    returning id into mid;
  return mid; -- null if the pair had already matched before
end $$;

revoke execute on function swipe(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function swipe(uuid, uuid, boolean) to service_role;

-- At most one "new post" email per recipient, per circle partner, per day.
create table if not exists email_log (
  member_id uuid not null references members(id) on delete cascade,
  partner_id uuid not null references members(id) on delete cascade,
  day date not null,
  created_at timestamptz not null default now(),
  primary key (member_id, partner_id, day)
);
alter table email_log enable row level security;
