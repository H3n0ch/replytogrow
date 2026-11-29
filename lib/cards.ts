import "server-only";
import { db } from "@/lib/supabase";
import { hasDatabase } from "@/lib/env";
import type { MemberCardData } from "@/components/member-card";
import { getSwipedIds, getWaitingLikerIds } from "@/lib/matches";

const CARD_FIELDS =
  "id, handle, avatar_url, display_name, name, one_liner, website, stage, bio, niches, looking_for, followers_count, onboarded_at, status";

type CardRow = {
  id: string;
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
  onboarded_at: string | null;
  status: string;
};

function toCard(r: CardRow): MemberCardData {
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
  return data ? toCard(data as CardRow) : null;
}

export type DeckItem = {
  memberId: string;
  card: MemberCardData;
  isNew: boolean;
  post: { url: string; text: string | null; postedAt: string | null } | null;
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Discover deck for one member: other onboarded members (not banned or paused, not the host) they have not liked or skipped yet,
 * ordered by shared niches, then new members (first week), then members with a recent post.
 */
export async function getDiscoverDeck(me: { id: string; niches: string[] }, limit = 50): Promise<DeckItem[]> {
  const { data: rows } = await db()
    .from("members")
    .select(CARD_FIELDS)
    .neq("id", me.id)
    .not("is_host", "is", true) // the host gets the separate "Your guide" card, never a Match card
    .not("onboarded_at", "is", null)
    .in("status", ["pending", "active"])
    .order("onboarded_at", { ascending: false })
    .limit(200);
  const [swiped, waiting] = await Promise.all([getSwipedIds(me.id), getWaitingLikerIds(me.id)]);
  const members = ((rows ?? []) as CardRow[]).filter((m) => !swiped.has(m.id));
  if (members.length === 0) return [];

  const { data: posts } = await db()
    .from("posts")
    .select("member_id, url, text, posted_at")
    .in("member_id", members.map((m) => m.id))
    .eq("hidden", false)
    .order("posted_at", { ascending: false });
  const latest = new Map<string, { url: string; text: string | null; posted_at: string | null }>();
  for (const p of posts ?? []) if (!latest.has(p.member_id)) latest.set(p.member_id, p);

  const mine = new Set(me.niches);
  const now = Date.now();
  return members
    .map((m) => {
      const sharedNiches = (m.niches ?? []).filter((n) => mine.has(n));
      const shared = sharedNiches.length;
      const isNew = m.onboarded_at ? now - new Date(m.onboarded_at).getTime() < WEEK_MS : false;
      const p = latest.get(m.id);
      return {
        shared,
        likedMe: waiting.has(m.id) ? 1 : 0,
        hasPost: p ? 1 : 0,
        item: {
          memberId: m.id,
          card: { ...toCard(m), sharedNiches },
          isNew,
          post: p ? { url: p.url, text: p.text, postedAt: p.posted_at } : null,
        } satisfies DeckItem,
      };
    })
    .sort(
      (a, b) =>
        b.likedMe - a.likedMe || // people waiting for my answer come first
        b.shared - a.shared ||
        Number(b.item.isNew) - Number(a.item.isNew) ||
        b.hasPost - a.hasPost,
    )
    .slice(0, limit)
    .map((x) => x.item);
}

export type GuideCard = {
  card: MemberCardData;
  post: { url: string; text: string | null; postedAt: string | null } | null;
};

/**
 * The host's optional "Your guide" card, shown first in Discover until the member followed or skipped it.
 * Null for the host, after the member dismissed it, or when no host exists.
 */
export async function getGuideCard(me: { id: string; is_host: boolean; guide_seen_at?: string | null }): Promise<GuideCard | null> {
  if (me.is_host || me.guide_seen_at) return null;
  const { data } = await db().from("members").select(CARD_FIELDS).eq("is_host", true).limit(1).maybeSingle();
  if (!data) return null;
  const host = data as CardRow;
  const { data: post } = await db()
    .from("posts")
    .select("url, text, posted_at")
    .eq("member_id", host.id)
    .eq("hidden", false)
    .order("posted_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return {
    card: toCard(host),
    post: post ? { url: post.url, text: post.text, postedAt: post.posted_at } : null,
  };
}
