import "server-only";
import { db } from "@/lib/supabase";

/**
 * Swipe, match, share:
 * 1. Members like or skip founders in /swipe. A mutual like is a match.
 * 2. Matches are a member's network.
 * 3. Members share their own X posts (one per day). Their network sees them in /home.
 * Nothing here looks at what members do on X.
 */

export type DeckItem = {
  id: string;
  handle: string;
  name: string | null;
  avatar_url: string | null;
  bio: string | null;
  niches: string[];
  shared_niches: string[];
  liked_me: boolean;
};

/** Already sorted by the database: liked me first, same niche, recently active. */
export async function getSwipeDeck(memberId: string): Promise<DeckItem[]> {
  const { data, error } = await db().rpc("swipe_deck", { p_member: memberId });
  if (error) console.error("[swipe_deck]", error);
  return ((data ?? []) as DeckItem[]).map((d) => ({
    ...d,
    niches: d.niches ?? [],
    shared_niches: d.shared_niches ?? [],
  }));
}

export type FeedItem = {
  share_id: string;
  post_url: string;
  note: string | null;
  created_at: string;
  handle: string;
  name: string | null;
  avatar_url: string | null;
  /** False for posts that are only here because the member's network is still small (same niche). */
  from_network: boolean;
};

export async function getFeed(memberId: string): Promise<FeedItem[]> {
  const { data, error } = await db().rpc("my_feed", { p_member: memberId });
  if (error) console.error("[my_feed]", error);
  return (data ?? []) as FeedItem[];
}

export type QueueItem = FeedItem & { x_post_id: string; reply_count: number };

/** Posts waiting for replies: fewest replies first, then oldest (sorted by the database). */
export async function getQueue(memberId: string): Promise<QueueItem[]> {
  const { data, error } = await db().rpc("reply_queue", { p_member: memberId });
  if (error) console.error("[reply_queue]", error);
  const items = (data ?? []) as QueueItem[];
  // One post per member: their newest. The database does this too (migration 010); this keeps the order it sent.
  const newest = new Map<string, string>();
  for (const it of items) {
    const seen = newest.get(it.handle);
    if (!seen || it.created_at > seen) newest.set(it.handle, it.created_at);
  }
  return items.filter((it) => newest.get(it.handle) === it.created_at);
}

export async function getNetworkCount(memberId: string): Promise<number> {
  const { data, error } = await db().rpc("my_network_count", { p_member: memberId });
  if (error) console.error("[my_network_count]", error);
  return typeof data === "number" ? data : 0;
}

export type NichePreview = { count: number; avatars: string[] };

export async function getNichePreview(niche: string): Promise<NichePreview> {
  const { data, error } = await db().rpc("niche_preview", { p_niche: niche });
  if (error || !data) return { count: 0, avatars: [] };
  const p = data as Partial<NichePreview>;
  return { count: p.count ?? 0, avatars: p.avatars ?? [] };
}

export type NetworkMember = {
  handle: string;
  name: string | null;
  avatarUrl: string | null;
  bio: string | null;
  niches: string[];
  matchedAt: string;
  /** True until this member opened /network after the match happened. */
  isNew: boolean;
};

/** Everyone this member matched with, newest match first. Removed (banned) members are left out. */
export async function getNetwork(memberId: string): Promise<NetworkMember[]> {
  const { data: rows } = await db()
    .from("matches")
    .select("member_a, member_b, a_seen_at, b_seen_at, created_at")
    .or(`member_a.eq.${memberId},member_b.eq.${memberId}`)
    .order("created_at", { ascending: false })
    .limit(500);
  const matches = rows ?? [];
  if (matches.length === 0) return [];

  const otherId = (r: (typeof matches)[number]) => (r.member_a === memberId ? r.member_b : r.member_a) as string;
  const { data: people } = await db()
    .from("members")
    .select("id, handle, display_name, name, avatar_url, bio, one_liner, niches, status")
    .in("id", matches.map(otherId));
  const byId = new Map((people ?? []).map((p) => [p.id as string, p]));

  return matches.flatMap((r) => {
    const p = byId.get(otherId(r));
    if (!p || p.status === "banned") return [];
    return [
      {
        handle: p.handle,
        name: p.display_name ?? p.name,
        avatarUrl: p.avatar_url,
        bio: p.bio ?? p.one_liner,
        niches: p.niches ?? [],
        matchedAt: r.created_at,
        isNew: !(r.member_a === memberId ? r.a_seen_at : r.b_seen_at),
      },
    ];
  });
}

/** Matches this member has not seen yet (for the header badge). */
export async function countUnseenMatches(memberId: string): Promise<number> {
  const [a, b] = await Promise.all([
    db().from("matches").select("id", { count: "exact", head: true }).eq("member_a", memberId).is("a_seen_at", null),
    db().from("matches").select("id", { count: "exact", head: true }).eq("member_b", memberId).is("b_seen_at", null),
  ]);
  return (a.count ?? 0) + (b.count ?? 0);
}

/** Mark matches as seen, which clears the header badge. Pass a match id to mark just that one. */
export async function markMatchesSeen(memberId: string, matchId?: string) {
  const now = new Date().toISOString();
  let a = db().from("matches").update({ a_seen_at: now }).eq("member_a", memberId).is("a_seen_at", null);
  let b = db().from("matches").update({ b_seen_at: now }).eq("member_b", memberId).is("b_seen_at", null);
  if (matchId) {
    a = a.eq("id", matchId);
    b = b.eq("id", matchId);
  }
  await Promise.all([a, b]);
}

export type MyPost = {
  id: string;
  url: string;
  note: string | null;
  created_at: string;
  reply_count: number;
  /** Still shown to others in the reply queue (the queue keeps posts for 7 days). */
  live: boolean;
};

/** The member's most recently shared post, so they can see it is out there. */
export async function getMyLatestPost(memberId: string): Promise<MyPost | null> {
  const { data, error } = await db()
    .from("posts")
    .select("id, url, note, created_at, reply_count")
    .eq("member_id", memberId)
    .eq("hidden", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) console.error("[my latest post]", error);
  if (!data) return null;
  const live = Date.now() - new Date(data.created_at as string).getTime() < 7 * 24 * 60 * 60 * 1000;
  return { ...(data as Omit<MyPost, "live">), live };
}
