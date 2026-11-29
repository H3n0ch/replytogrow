-- 004: "new match" notifications. Each side of a match has its own seen timestamp.
-- The member who completes the match sees the "It's a match!" screen right away (marked seen by the app);
-- the other member gets a "Matches" badge in the header until they open /matches.
-- Safe to run more than once. Run after 003_matches.sql.

alter table matches add column if not exists a_seen_at timestamptz;
alter table matches add column if not exists b_seen_at timestamptz;
