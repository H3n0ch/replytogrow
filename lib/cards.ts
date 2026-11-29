import "server-only";
import { db } from "@/lib/supabase";
import { hasDatabase } from "@/lib/env";
import type { MemberCardData } from "@/components/member-card";

const CARD_FIELDS =
  "handle, avatar_url, display_name, name, one_liner, website, stage, bio, niches, looking_for, followers_count";

type CardRow = {
  handle: string;
  avatar_url: string | null;
  display_name: string | null;
  name: string | null;
  one_liner: string | null;
  website: string | null;
  stage: string | null;
  bio: string | null;
  niches: string[] | null;
  looking_for: string[] | null;
  followers_count: number | null;
};

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Public card for /u/[handle]. Only onboarded, non-banned members. */
export async function getPublicCard(handle: string): Promise<MemberCardData | null> {
  if (!hasDatabase() || !/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
  const { data } = await db()
    .from("members")
    .select(CARD_FIELDS)
    .ilike("handle", escapeLike(handle))
    .not("onboarded_at", "is", null)
    .neq("status", "banned")
    .maybeSingle();
  if (!data) return null;
  const r = data as CardRow;
  return {
    handle: r.handle,
    avatarUrl: r.avatar_url,
    displayName: r.display_name ?? r.name,
    oneLiner: r.one_liner,
    website: r.website,
    stage: r.stage,
    bio: r.bio,
    niches: r.niches ?? [],
    lookingFor: r.looking_for ?? [],
    followers: r.followers_count,
  };
}
