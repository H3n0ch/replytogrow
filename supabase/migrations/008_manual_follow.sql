-- 008: free, manual follow confirmation (no paid X API).
-- A member taps "I followed" (claim); the person they followed confirms it ("Yes, they follow me"),
-- which sets the existing a_followed_at / b_followed_at. The *_follow_checked_at columns from 005 are no longer used.
-- Safe to run more than once. Run after 007_guide_card.sql.

alter table matches add column if not exists a_follow_claimed_at timestamptz;
alter table matches add column if not exists b_follow_claimed_at timestamptz;
