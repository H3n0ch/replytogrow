-- Reply to Grow schema. Run once in the Supabase SQL editor.
-- All access goes through server routes with the service role key.
-- RLS is enabled with no policies, so anon/authenticated keys can read nothing.

create extension if not exists pgcrypto;

create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  x_user_id text unique not null,
  handle text not null,
  name text,
  avatar_url text,
  followers_count int,
  is_premium boolean default false,
  niche text,
  bio text,
  follows_host boolean default false,
  follow_checked_at timestamptz,
  plan text check (plan in ('founding','lifetime')),
  dodo_customer_id text,
  status text not null default 'pending' check (status in ('pending','active','paused','banned')),
  points int not null default 0,
  is_host boolean default false,
  last_login_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  x_post_id text unique not null,
  url text not null,
  text text,
  posted_at timestamptz,
  is_daily_thread boolean default false,
  hidden boolean not null default false,
  created_at timestamptz default now()
);

create table if not exists replies (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  x_reply_id text unique not null,
  url text not null,
  target_post_id uuid references posts(id),
  target_member_id uuid references members(id),
  text text,
  quality_score numeric,
  points_awarded int default 0,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reject_reason text,
  verified_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists point_events (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members(id) on delete cascade,
  reason text not null check (reason in ('reply','daily_thread_reply','author_answered','bonus','penalty')),
  points int not null,
  reply_id uuid references replies(id),
  created_at timestamptz default now()
);

create table if not exists daily_caps (
  member_id uuid references members(id) on delete cascade,
  day date not null,
  scored_replies int not null default 0,
  primary key (member_id, day)
);

create table if not exists syndication_cache (
  x_post_id text primary key,
  payload jsonb not null,
  fetched_at timestamptz default now()
);

-- Optional automatic follow check (off at launch)
create table if not exists host_followers (
  x_user_id text primary key,
  refreshed_at timestamptz not null default now()
);

create index if not exists posts_member_posted_idx on posts (member_id, posted_at desc);
create index if not exists replies_member_idx on replies (member_id, created_at desc);
create index if not exists replies_status_idx on replies (status, created_at desc);
create index if not exists point_events_member_idx on point_events (member_id, created_at desc);
create index if not exists point_events_created_idx on point_events (created_at);

alter table members enable row level security;
alter table posts enable row level security;
alter table replies enable row level security;
alter table point_events enable row level security;
alter table daily_caps enable row level security;
alter table syndication_cache enable row level security;
alter table host_followers enable row level security;

-- Member card (onboarding). Safe to run again on an existing database.
alter table members add column if not exists email text;
alter table members add column if not exists display_name text;
alter table members add column if not exists niches text[] not null default '{}';
alter table members add column if not exists one_liner text;
alter table members add column if not exists website text;
alter table members add column if not exists stage text check (stage in ('idea','building','launched','revenue'));
alter table members add column if not exists looking_for text[] not null default '{}';
alter table members add column if not exists onboarded_at timestamptz;
alter table members add column if not exists follow_claimed_at timestamptz;
alter table members add column if not exists dodo_customer_id text;

-- See supabase/migrations/002_rest.sql (run it after this file).
