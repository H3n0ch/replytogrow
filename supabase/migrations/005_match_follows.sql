-- 005: follow each other after a match, checked with the X API.
-- Each side clicks "Follow on X" (X's own dialog), then "I followed, check it". The app looks up
-- the member's most recent follows on X and records the follow when it finds the match there.
-- Follows are shown on the match, never rewarded with points.
-- Safe to run more than once. Run after 004_match_notifications.sql.

alter table matches add column if not exists a_followed_at timestamptz;
alter table matches add column if not exists b_followed_at timestamptz;
-- Last time each side asked for a check (each check costs an X API call, so they are rate limited).
alter table matches add column if not exists a_follow_checked_at timestamptz;
alter table matches add column if not exists b_follow_checked_at timestamptz;
