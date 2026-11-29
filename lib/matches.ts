import "server-only";
import { db } from "@/lib/supabase";
import { QUEUE_WINDOW_H } from "@/lib/queue";

/**
 * Match flow:
 * 1. Both like each other in Discover → match.
 * 2. The member who tapped Match first (initiator) follows on X and taps "I followed"; the other member
 *    confirms it, then follows back, and the initiator confirms. Within 7 days, or the match expires. Free, no X API.
 * 3. Both follows confirmed → match complete → both are in each other's circle.
 * 4. In the circle, members share new posts (notifies the circle) and reply to each other.
 *    Points come only from verified replies; follows earn nothing.
 */

export type MatchStatus = "open" | "completed" | "expired";

export type MatchItem = {
  id: string;
  status: MatchStatus;
  /** True until this member opened /matches after the match happened. */
  isNew: boolean;
  /** I liked first, so I follow first. Null for old matches without a recorded initiator (no order). */
  iStarted: boolean | null;
  /** Follow on X confirmed by the other member (see confirmFollow). */
  iFollowed: boolean;
  theyFollowed: boolean;
  /** Tapped "I followed", not confirmed yet. */
  iClaimed: boolean;
  theyClaimed: boolean;
  /** I have a non-rejected reply to their newest post. */
  repliedToLatest: boolean;
  createdAt: string;
  expiresAt: string;
  other: {
    id: string;
    handle: string;
    displayName: string | null;
    avatarUrl: string | null;
    oneLiner: string | null;
    niches: string[];
  };
  /** The other member's newest post in the queue: the one to reply to. */
  post: { postId: string; url: string; text: string | null; postedAt: string | null } | null;
};

type Row = {
  id: string;
  member_a: string;
  member_b: string;
  a_seen_at: string | null;
  initiator: string | null;
  a_followed_at: string | null;
  b_followed_at: string | null;
  a_follow_claimed_at: string | null;
  b_follow_claimed_at: string | null;
  b_seen_at: string | null;
  expires_at: string;
  created_at: string;
};

type OtherRow = {
  id: string;
  handle: string;
  display_name: string | null;
  name: string | null;
  avatar_url: string | null;
  one_liner: string | null;
  niches: string[] | null;
  status: string;
};

export async function getMatches(meId: string): Promise<MatchItem[]> {
  const { data } = await db()
    .from("matches")
    .select("id, member_a, member_b, initiator, a_seen_at, b_seen_at, a_followed_at, b_followed_at, a_follow_claimed_at, b_follow_claimed_at, expires_at, created_at")
    .or(`member_a.eq.${meId},member_b.eq.${meId}`)
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as Row[];
  if (rows.length === 0) return [];

  const otherIds = rows.map((r) => (r.member_a === meId ? r.member_b : r.member_a));
  const since = new Date(Date.now() - QUEUE_WINDOW_H * 60 * 60 * 1000).toISOString();

  const [{ data: members }, { data: posts }, { data: replies }] = await Promise.all([
    db()
      .from("members")
      .select("id, handle, display_name, name, avatar_url, one_liner, niches, status")
      .in("id", otherIds),
    db()
      .from("posts")
      .select("id, member_id, url, text, posted_at")
      .in("member_id", otherIds)
      .eq("hidden", false)
      .gte("posted_at", since)
      .order("posted_at", { ascending: false }),
    // My replies to my matches in the last day (their posts in view are at most 24h old). Rejected ones do not count.
    db()
      .from("replies")
      .select("target_post_id")
      .eq("member_id", meId)
      .neq("status", "rejected")
      .gte("created_at", since)
      .in("target_member_id", otherIds),
  ]);

  const byId = new Map(((members ?? []) as OtherRow[]).map((m) => [m.id, m]));
  const latestPost = new Map<string, { id: string; url: string; text: string | null; posted_at: string | null }>();
  for (const p of posts ?? []) if (!latestPost.has(p.member_id)) latestPost.set(p.member_id, p);
  const repliedPosts = new Set((replies ?? []).map((x) => x.target_post_id as string));

  const now = Date.now();
  return rows.flatMap((r) => {
    const otherId = r.member_a === meId ? r.member_b : r.member_a;
    const o = byId.get(otherId);
    if (!o || o.status === "banned") return [];
    const iAmA = r.member_a === meId;
    const iFollowed = Boolean(iAmA ? r.a_followed_at : r.b_followed_at);
    const theyFollowed = Boolean(iAmA ? r.b_followed_at : r.a_followed_at);
    const status: MatchStatus =
      iFollowed && theyFollowed ? "completed" : new Date(r.expires_at).getTime() < now ? "expired" : "open";
    const p = latestPost.get(otherId);
    return [
      {
        id: r.id,
        status,
        isNew: !(iAmA ? r.a_seen_at : r.b_seen_at),
        iStarted: r.initiator ? r.initiator === meId : null,
        iFollowed,
        theyFollowed,
        iClaimed: !iFollowed && Boolean(iAmA ? r.a_follow_claimed_at : r.b_follow_claimed_at),
        theyClaimed: !theyFollowed && Boolean(iAmA ? r.b_follow_claimed_at : r.a_follow_claimed_at),
        repliedToLatest: p ? repliedPosts.has(p.id) : false,
        createdAt: r.created_at,
        expiresAt: r.expires_at,
        other: {
          id: o.id,
          handle: o.handle,
          displayName: o.display_name ?? o.name,
          avatarUrl: o.avatar_url,
          oneLiner: o.one_liner,
          niches: o.niches ?? [],
        },
        post: p ? { postId: p.id, url: p.url, text: p.text, postedAt: p.posted_at } : null,
      },
    ];
  });
}

export type DailyThread = {
  postId: string;
  url: string;
  text: string | null;
  postedAt: string | null;
  host: { handle: string; avatarUrl: string | null };
  iReplied: boolean;
};

/** Today's daily thread from the host (last 24h), shown on top of Matches. Null for the host or when there is none. */
export async function getDailyThread(meId: string): Promise<DailyThread | null> {
  const since = new Date(Date.now() - QUEUE_WINDOW_H * 60 * 60 * 1000).toISOString();
  const { data } = await db()
    .from("posts")
    .select("id, member_id, url, text, posted_at, members!inner(handle, avatar_url)")
    .eq("is_daily_thread", true)
    .eq("hidden", false)
    .gte("posted_at", since)
    .order("posted_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const post = data as unknown as
    | { id: string; member_id: string; url: string; text: string | null; posted_at: string | null; members: { handle: string; avatar_url: string | null } }
    | null;
  if (!post || post.member_id === meId) return null;
  const { count } = await db()
    .from("replies")
    .select("id", { count: "exact", head: true })
    .eq("member_id", meId)
    .eq("target_post_id", post.id)
    .neq("status", "rejected");
  return {
    postId: post.id,
    url: post.url,
    text: post.text,
    postedAt: post.posted_at,
    host: { handle: post.members.handle, avatarUrl: post.members.avatar_url },
    iReplied: (count ?? 0) > 0,
  };
}

/** Matches this member has not seen yet (for the header badge). */
export async function countUnseenMatches(meId: string): Promise<number> {
  const [a, b] = await Promise.all([
    db().from("matches").select("id", { count: "exact", head: true }).eq("member_a", meId).is("a_seen_at", null),
    db().from("matches").select("id", { count: "exact", head: true }).eq("member_b", meId).is("b_seen_at", null),
  ]);
  return (a.count ?? 0) + (b.count ?? 0);
}

/** Opening /matches marks every match as seen, which clears the badge. */
export async function markMatchesSeen(meId: string) {
  const now = new Date().toISOString();
  await Promise.all([
    db().from("matches").update({ a_seen_at: now }).eq("member_a", meId).is("a_seen_at", null),
    db().from("matches").update({ b_seen_at: now }).eq("member_b", meId).is("b_seen_at", null),
  ]);
}

/**
 * People who liked this member and are still waiting for an answer
 * (this member has not liked or skipped them yet). Banned/paused likers are left out.
 */
export async function getWaitingLikerIds(meId: string): Promise<Set<string>> {
  const [{ data: likes }, swiped] = await Promise.all([
    db()
      .from("swipes")
      .select("from_member, members!swipes_from_member_fkey!inner(status, onboarded_at)")
      .eq("to_member", meId)
      .eq("liked", true)
      .in("members.status", ["pending", "active"])
      .not("members.onboarded_at", "is", null),
    getSwipedIds(meId),
  ]);
  return new Set((likes ?? []).map((l) => l.from_member as string).filter((id) => !swiped.has(id)));
}

/** Members this member already liked or skipped, so Discover does not show them again. */
export async function getSwipedIds(meId: string): Promise<Set<string>> {
  const { data } = await db().from("swipes").select("to_member").eq("from_member", meId);
  return new Set((data ?? []).map((r) => r.to_member as string));
}

/** Header badge: circle posts I haven't replied to + follows waiting for my confirmation. */
export async function countCircleToReply(meId: string): Promise<number> {
  const all = await getMatches(meId);
  return all.filter(
    (m) => (m.status === "completed" && m.post && !m.repliedToLatest) || (m.status === "open" && m.theyClaimed),
  ).length;
}

/** Member ids in this member's circle: matches where both follows are confirmed. */
export async function getCircleIds(meId: string): Promise<string[]> {
  const { data } = await db()
    .from("matches")
    .select("member_a, member_b")
    .or(`member_a.eq.${meId},member_b.eq.${meId}`)
    .not("a_followed_at", "is", null)
    .not("b_followed_at", "is", null);
  return (data ?? []).map((r) => (r.member_a === meId ? r.member_b : r.member_a) as string);
}
