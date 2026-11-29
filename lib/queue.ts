import "server-only";
import { db } from "@/lib/supabase";

const HOUR = 60 * 60 * 1000;
export const QUEUE_WINDOW_H = 24; // posts older than this leave the queue
const FRESH_H = 2; // posts younger than this go to the top (the window X uses to test a post)
const GRACE_DAYS = 3; // new members show up even before they earned points

export type QueueItem = {
  postId: string;
  url: string;
  text: string | null;
  postedAt: string | null;
  isDailyThread: boolean;
  isFresh: boolean;
  owner: {
    handle: string;
    displayName: string | null;
    avatarUrl: string | null;
    sharedNiches: string[];
    weekPoints: number;
  };
};

type Row = {
  id: string;
  member_id: string;
  url: string;
  text: string | null;
  posted_at: string | null;
  is_daily_thread: boolean;
  members: {
    handle: string;
    display_name: string | null;
    name: string | null;
    avatar_url: string | null;
    niches: string[] | null;
    status: string;
    is_host: boolean;
    created_at: string;
  };
};

/**
 * The reply queue for one member:
 * 1. today's daily thread, 2. fresh posts (< 2h), then shared niches, owner's points this week, newest.
 * Excludes own posts, posts already replied to, hidden posts, inactive owners,
 * and owners who gave no approved reply in 7 days (after a short grace period).
 */
export async function getQueue(me: { id: string; niches: string[] }): Promise<QueueItem[]> {
  const since = new Date(Date.now() - QUEUE_WINDOW_H * HOUR).toISOString();
  const weekAgo = new Date(Date.now() - 7 * 24 * HOUR).toISOString();

  const [{ data: posts }, { data: mine }, { data: events }] = await Promise.all([
    db()
      .from("posts")
      .select(
        "id, member_id, url, text, posted_at, is_daily_thread, members!inner(handle, display_name, name, avatar_url, niches, status, is_host, created_at)",
      )
      .eq("hidden", false)
      .neq("member_id", me.id)
      .eq("members.status", "active")
      .gte("posted_at", since)
      .order("posted_at", { ascending: false })
      .limit(300),
    db().from("replies").select("target_post_id").eq("member_id", me.id).neq("status", "rejected").gte("created_at", since),
    db().from("point_events").select("member_id, points").gte("created_at", weekAgo),
  ]);

  const replied = new Set((mine ?? []).map((r) => r.target_post_id));
  const weekPoints = new Map<string, number>();
  for (const e of events ?? []) weekPoints.set(e.member_id, (weekPoints.get(e.member_id) ?? 0) + e.points);

  const myNiches = new Set(me.niches);
  const now = Date.now();
  const items = ((posts ?? []) as unknown as Row[])
    .filter((p) => !replied.has(p.id))
    .filter((p) => {
      const m = p.members;
      const isNew = now - new Date(m.created_at).getTime() < GRACE_DAYS * 24 * HOUR;
      return m.is_host || isNew || (weekPoints.get(p.member_id) ?? 0) > 0;
    })
    .map((p) => {
      const postedMs = p.posted_at ? new Date(p.posted_at).getTime() : 0;
      return {
        postId: p.id,
        url: p.url,
        text: p.text,
        postedAt: p.posted_at,
        isDailyThread: p.is_daily_thread,
        isFresh: now - postedMs < FRESH_H * HOUR,
        owner: {
          handle: p.members.handle,
          displayName: p.members.display_name ?? p.members.name,
          avatarUrl: p.members.avatar_url,
          sharedNiches: (p.members.niches ?? []).filter((n) => myNiches.has(n)),
          weekPoints: weekPoints.get(p.member_id) ?? 0,
        },
      } satisfies QueueItem;
    });

  return items.sort(
    (a, b) =>
      Number(b.isDailyThread) - Number(a.isDailyThread) ||
      Number(b.isFresh) - Number(a.isFresh) ||
      b.owner.sharedNiches.length - a.owner.sharedNiches.length ||
      b.owner.weekPoints - a.owner.weekPoints ||
      (b.postedAt ?? "").localeCompare(a.postedAt ?? ""),
  );
}
