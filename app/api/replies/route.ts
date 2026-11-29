import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { canonicalUrl, cleanText, getPost, parsePostId } from "@/lib/x/syndication";

const MIN_CHARS = 50;
const MAX_AGE_MS = 48 * 60 * 60 * 1000;
// No daily limit by default: the more members engage, the better. Set DAILY_REPLY_CAP only to brake abuse.
const DAILY_CAP = Number(process.env.DAILY_REPLY_CAP) || 0;

type Result = { status: "pending" | "rejected"; message: string };

const json = (body: Result | { error: string }, status = 200) => NextResponse.json(body, { status });

/**
 * POST { url } : a member submits the link to their reply on X.
 * Free checks run here. Replies that pass stay "pending" until the host approves them
 * (points are awarded on approval). Failed checks are stored as "rejected" with a reason.
 */
export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return json({ error: "Please sign in again." }, 401);

  const body = (await req.json().catch(() => null)) as { url?: unknown } | null;
  const id = typeof body?.url === "string" ? parsePostId(body.url) : null;
  if (!id) return json({ error: "That is not a link to a post on X. Copy the link of your reply and try again." }, 400);

  const { data: me } = await db().from("members").select("id, handle, status").eq("id", session.memberId).maybeSingle();
  if (!me) return json({ error: "Please sign in again." }, 401);
  if (me.status !== "active") return json({ error: "Replies count once your seat is approved." }, 403);

  // 1. Each reply link counts once, for everyone.
  const { data: existing } = await db().from("replies").select("id, member_id").eq("x_reply_id", id).maybeSingle();
  if (existing) {
    return json({
      error: existing.member_id === me.id ? "You already submitted this reply." : "This reply was already submitted.",
    }, 409);
  }

  // 2. Optional daily cap (off unless DAILY_REPLY_CAP is set; submissions today that were not rejected, UTC day).
  if (DAILY_CAP > 0) {
    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const { count: today } = await db()
      .from("replies")
      .select("id", { count: "exact", head: true })
      .eq("member_id", me.id)
      .neq("status", "rejected")
      .gte("created_at", dayStart.toISOString());
    if ((today ?? 0) >= DAILY_CAP) {
      return json({ error: `You reached today's limit of ${DAILY_CAP} replies. It resets at 00:00 UTC.` }, 429);
    }
  }

  // 3. Fetch the reply (cached, free).
  const lookup = await getPost(id);
  if (!lookup.ok) {
    return json({
      error:
        lookup.reason === "not_found"
          ? "We could not find that post. Is it deleted or from a protected account?"
          : "Could not verify yet, try again in a minute.",
    }, 502);
  }
  const reply = lookup.post;

  // 4. Checks. The first failing check becomes the reject reason.
  let reason: string | null = null;
  let target: { id: string; member_id: string; is_daily_thread: boolean } | null = null;

  if (reply.authorHandle.toLowerCase() !== me.handle.toLowerCase()) {
    reason = `This reply was posted by @${reply.authorHandle}, not by you (@${me.handle}).`;
  } else if (!reply.inReplyToId) {
    reason = "This is not a reply. Paste the link to your reply, not to the original post.";
  } else {
    const { data: post } = await db()
      .from("posts")
      .select("id, member_id, is_daily_thread, hidden, members!inner(status)")
      .eq("x_post_id", reply.inReplyToId)
      .maybeSingle();
    const owner = post as unknown as
      | { id: string; member_id: string; is_daily_thread: boolean; hidden: boolean; members: { status: string } }
      | null;
    if (!owner || owner.hidden) {
      reason = "This replies to a post that is not in the queue. Only replies to members' queue posts count.";
    } else if (owner.member_id === me.id) {
      reason = "Replies to your own posts do not count.";
    } else if (owner.members.status !== "active") {
      reason = "The author of that post is not an active member right now.";
    } else {
      target = owner;
    }
  }

  if (!reason && Date.now() - new Date(reply.createdAt).getTime() > MAX_AGE_MS) {
    reason = "This reply is older than 48 hours. Submit replies within 2 days.";
  }
  if (!reason && cleanText(reply.text).length < MIN_CHARS) {
    reason = `Too short. Write at least ${MIN_CHARS} characters (without @mentions and links) that add something.`;
  }

  const { error } = await db().from("replies").insert({
    member_id: me.id,
    x_reply_id: id,
    url: canonicalUrl(reply.authorHandle, id),
    target_post_id: target?.id ?? null,
    target_member_id: target?.member_id ?? null,
    text: reply.text,
    status: reason ? "rejected" : "pending",
    reject_reason: reason,
    verified_at: new Date().toISOString(),
  });
  if (error) {
    if (error.code === "23505") return json({ error: "This reply was already submitted." }, 409);
    console.error("[replies] insert failed", error);
    return json({ error: "Could not save your reply. Please try again." }, 500);
  }

  if (reason) console.info("[replies] rejected", { member: me.handle, id, reason });

  return json(
    reason
      ? { status: "rejected", message: reason }
      : {
          status: "pending",
          message: target?.is_daily_thread
            ? "Verified. Daily thread replies count double once approved."
            : "Verified. Points land once the host approves it.",
        },
  );
}
