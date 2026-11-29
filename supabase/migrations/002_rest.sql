-- 002: replies inbox, payments (Dodo), atomic point awards.
-- Safe to run more than once.

alter table members add column if not exists replies_seen_at timestamptz;

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'dodo',
  payment_id text unique not null,
  member_id uuid references members(id) on delete set null,
  email text,
  amount int,
  currency text,
  refunded_at timestamptz,
  created_at timestamptz default now()
);
alter table payments enable row level security;

create index if not exists replies_target_member_idx on replies (target_member_id, created_at desc);
create index if not exists posts_posted_idx on posts (posted_at desc);

-- Approve one pending reply and award its points in a single transaction.
-- 10 points, 20 when it replies to the daily thread. Returns the points (0 if nothing changed).
create or replace function approve_reply(p_reply_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  r replies%rowtype;
  is_daily boolean;
  pts int;
begin
  select * into r from replies where id = p_reply_id for update;
  if not found or r.status <> 'pending' then
    return 0;
  end if;

  select coalesce(p.is_daily_thread, false) into is_daily from posts p where p.id = r.target_post_id;
  pts := case when is_daily then 20 else 10 end;

  update replies set status = 'approved', points_awarded = pts where id = r.id;
  insert into point_events (member_id, reason, points, reply_id)
    values (r.member_id, case when is_daily then 'daily_thread_reply' else 'reply' end, pts, r.id);
  update members set points = points + pts where id = r.member_id;
  insert into daily_caps (member_id, day, scored_replies)
    values (r.member_id, (r.created_at at time zone 'utc')::date, 1)
    on conflict (member_id, day) do update set scored_replies = daily_caps.scored_replies + 1;
  return pts;
end $$;

-- Give or take points by hand (bonus or penalty).
create or replace function adjust_points(p_member_id uuid, p_points int, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into point_events (member_id, reason, points) values (p_member_id, p_reason, p_points);
  update members set points = points + p_points where id = p_member_id;
end $$;

revoke execute on function approve_reply(uuid) from public, anon, authenticated;
revoke execute on function adjust_points(uuid, int, text) from public, anon, authenticated;
grant execute on function approve_reply(uuid) to service_role;
grant execute on function adjust_points(uuid, int, text) to service_role;
