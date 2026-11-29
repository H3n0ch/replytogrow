import "server-only";
import { db } from "@/lib/supabase";
import { hasDatabase } from "@/lib/env";
import { weekStartUtc } from "@/lib/stats";
import type { MemberCardData } from "@/components/member-card";

/**
 * Public founder directory, ranked by engagement: X pushes accounts that post and talk,
 * so the useful signal is who replies, who answers back and who posted recently.
 */

export const FOUNDER_SORTS = {
  active: "Most active this week",
  replyback: "Best at replying back",
  new: "New founders",
} as const;
export type FounderSort = keyof typeof FOUNDER_SORTS;

export type FounderItem = {
  memberId: string;
  card: MemberCardData;
  /** Non-rejected replies this member wrote since Monday 00:00 UTC. */
  repliesThisWeek: number;
  /** Share (0–100) of members who replied to them in the last 30 days that they replied to as well. Null with no incoming replies. */
  replyBackRate: number | null;
  lastPostAt: string | null;
  postedToday: boolean;
  lastActiveAt: string | null;
  isNew: boolean;
  /** Viewer state (signed-in only). */
  liked: boolean;
  matched: boolean;
};

type Row = {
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
  last_login_at: string | null;
};

const DAY = 24 * 60 * 60 * 1000;
const maxIso = (...xs: (string | null | undefined)[]) =>
  xs.filter(Boolean).sort().at(-1) ?? null;

export async function getFounders(opts: {
  sort: FounderSort;
  niche: string | null;
  viewerId: string | null;
}): Promise<FounderItem[]> {
  if (!hasDatabase()) return [];
  const monthAgo = new Date(Date.now() - 30 * DAY).toISOString();
  const weekStart = weekStartUtc().toISOString();

  let q = db()
    .from("members")
    .select(
      "id, handle, avatar_url, display_name, name, one_liner, website, stage, bio, niches, looking_for, followers_count, onboarded_at, last_login_at",
    )
    .not("onboarded_at", "is", null)
    .in("status", ["pending", "active"])
    .limit(300);
  if (opts.niche) q = q.contains("niches", [opts.niche]);

  const [{ data: rows }, { data: replies }, { data: posts }, swipes, matches] = await Promise.all([
    q,
    db()
      .from("replies")
      .select("member_id, target_member_id, created_at")
      .neq("status", "rejected")
      .gte("created_at", monthAgo),
    db().from("posts").select("member_id, posted_at").eq("hidden", false).gte("posted_at", monthAgo),
    opts.viewerId
      ? db().from("swipes").select("to_member, liked").eq("from_member", opts.viewerId)
      : Promise.resolve({ data: [] as { to_member: string; liked: boolean }[] }),
    opts.viewerId
      ? db().from("matches").select("member_a, member_b").or(`member_a.eq.${opts.viewerId},member_b.eq.${opts.viewerId}`)
      : Promise.resolve({ data: [] as { member_a: string; member_b: string }[] }),
  ]);

  const members = ((rows ?? []) as Row[]).filter((m) => m.id !== opts.viewerId);
  const replyRows = (replies ?? []) as { member_id: string; target_member_id: string | null; created_at: string }[];

  const weekCount = new Map<string, number>();
  const lastReply = new Map<string, string>();
  const gave = new Map<string, Set<string>>(); // member -> people they replied to
  const got = new Map<string, Set<string>>(); // member -> people who replied to them
  for (const r of replyRows) {
    if (r.created_at >= weekStart) weekCount.set(r.member_id, (weekCount.get(r.member_id) ?? 0) + 1);
    lastReply.set(r.member_id, maxIso(lastReply.get(r.member_id), r.created_at)!);
    if (!r.target_member_id) continue;
    if (!gave.has(r.member_id)) gave.set(r.member_id, new Set());
    gave.get(r.member_id)!.add(r.target_member_id);
    if (!got.has(r.target_member_id)) got.set(r.target_member_id, new Set());
    got.get(r.target_member_id)!.add(r.member_id);
  }
  const lastPost = new Map<string, string>();
  for (const p of posts ?? []) lastPost.set(p.member_id, maxIso(lastPost.get(p.member_id), p.posted_at)!);

  const liked = new Set((swipes.data ?? []).filter((s) => s.liked).map((s) => s.to_member));
  const matched = new Set(
    (matches.data ?? []).map((m) => (m.member_a === opts.viewerId ? m.member_b : m.member_a)),
  );

  const now = Date.now();
  const items: FounderItem[] = members.map((m) => {
    const incoming = got.get(m.id);
    const outgoing = gave.get(m.id) ?? new Set<string>();
    const answered = incoming ? [...incoming].filter((id) => outgoing.has(id)).length : 0;
    return {
      memberId: m.id,
      card: {
        handle: m.handle,
        avatarUrl: m.avatar_url,
        displayName: m.display_name ?? m.name,
        oneLiner: m.one_liner,
        website: m.website,
        stage: m.stage,
        bio: m.bio,
        niches: m.niches ?? [],
        lookingFor: m.looking_for ?? [],
        followers: m.followers_count,
      },
      repliesThisWeek: weekCount.get(m.id) ?? 0,
      replyBackRate: incoming && incoming.size > 0 ? Math.round((answered / incoming.size) * 100) : null,
      lastPostAt: lastPost.get(m.id) ?? null,
      postedToday: lastPost.has(m.id) && now - new Date(lastPost.get(m.id)!).getTime() < DAY,
      lastActiveAt: maxIso(m.last_login_at, lastReply.get(m.id), lastPost.get(m.id)),
      isNew: m.onboarded_at ? now - new Date(m.onboarded_at).getTime() < 7 * DAY : false,
      liked: liked.has(m.id),
      matched: matched.has(m.id),
    };
  });

  const by = (a: string | null, b: string | null) => (b ?? "").localeCompare(a ?? "");
  const sorters: Record<FounderSort, (a: FounderItem, b: FounderItem) => number> = {
    active: (a, b) => b.repliesThisWeek - a.repliesThisWeek || by(a.lastActiveAt, b.lastActiveAt),
    replyback: (a, b) =>
      (b.replyBackRate ?? -1) - (a.replyBackRate ?? -1) || b.repliesThisWeek - a.repliesThisWeek,
    new: (a, b) => Number(b.isNew) - Number(a.isNew) || by(a.lastActiveAt, b.lastActiveAt),
  };
  return items.sort(sorters[opts.sort]);
}
