-- 007: the host's optional "Your guide" card, shown first in Discover until the member follows or skips it.
-- Safe to run more than once. Run after 006_circle.sql.

alter table members add column if not exists guide_seen_at timestamptz;
