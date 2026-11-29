import "server-only";
import { db } from "@/lib/supabase";

export type InboxItem = {
  id: string;
  url: string;
  text: string | null;
  status: "pending" | "approved";
  createdAt: string;
  isNew: boolean;
  from: { handle: string; avatarUrl: string | null };
  postUrl: string | null;
};

/** Replies other members wrote on my posts (last 7 days). Rejected ones are left out. */
export async function getInbox(memberId: string, seenAt: string | null): Promise<InboxItem[]> {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await db()
    .from("replies")
    .select("id, url, text, status, created_at, members!replies_member_id_fkey(handle, avatar_url), posts(url)")
    .eq("target_member_id", memberId)
    .in("status", ["pending", "approved"])
    .gte("created_at", weekAgo)
    .order("created_at", { ascending: false })
    .limit(100);

  type Row = {
    id: string;
    url: string;
    text: string | null;
    status: "pending" | "approved";
    created_at: string;
    members: { handle: string; avatar_url: string | null };
    posts: { url: string } | null;
  };
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    url: r.url,
    text: r.text,
    status: r.status,
    createdAt: r.created_at,
    isNew: !seenAt || r.created_at > seenAt,
    from: { handle: r.members.handle, avatarUrl: r.members.avatar_url },
    postUrl: r.posts?.url ?? null,
  }));
}

/** Count for the "Replies" badge in the header. */
export async function getUnseenReplyCount(memberId: string, seenAt: string | null): Promise<number> {
  let q = db()
    .from("replies")
    .select("id", { count: "exact", head: true })
    .eq("target_member_id", memberId)
    .in("status", ["pending", "approved"]);
  if (seenAt) q = q.gt("created_at", seenAt);
  const { count } = await q;
  return count ?? 0;
}
