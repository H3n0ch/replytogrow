"use server";

import { refresh } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { XApiError, cleanText, getRecentPosts, wordCount } from "@/lib/x/api";
import { getAccessToken, takeFetchSlot } from "@/lib/x/tokens";

export type ShareResult = {
  ok: boolean;
  message: string;
  /** Set when the member has to sign in with X again before the one-click buttons work. */
  reconnect?: boolean;
  /** The post that was shared. */
  url?: string;
};

/** A reply needs this many words (not counting @mentions and links) to earn credit. */
const MIN_REPLY_WORDS = 10;

async function share(memberId: string, url: string, note: string | null): Promise<ShareResult> {
  const { error } = await db().rpc("share_post", {
    p_member: memberId,
    p_url: url.slice(0, 500),
    p_note: note ? note.slice(0, 500) : null,
  });
  if (error) {
    // P0001 = raised on purpose by the function, with a message meant for the member.
    if (error.code === "P0001") {
      // Not a failure from the member's view: the post is already out there (shown below the card).
      if (error.message === "This post was already shared") {
        return { ok: true, message: "This post is already in the reply queue. Post something new on X to share again." };
      }
      return { ok: false, message: error.message };
    }
    console.error("[share_post]", error);
    return { ok: false, message: "Could not share the post. Please try again." };
  }
  refresh();
  return { ok: true, message: "Shared. It is in the reply queue now.", url };
}

/**
 * Share one of your own X posts by link. share_post() enforces the rules
 * (member, own post, not shared before, 1 credit).
 */
export async function sharePost(url: string, note: string): Promise<ShareResult> {
  const session = await requireSession();
  return share(session.memberId, String(url ?? ""), String(note ?? "") || null);
}

/**
 * Token, current handle (X handles can change after sign-in) and a 30 second cooldown,
 * or the reason the member cannot use the X API right now.
 */
async function xAccess(memberId: string): Promise<{ token: string; handle: string } | ShareResult> {
  const { data: me } = await db().from("members").select("handle").eq("id", memberId).maybeSingle();
  if (!me) return { ok: false, message: "Please sign in again." };
  const token = await getAccessToken(memberId);
  if (!token) {
    return { ok: false, reconnect: true, message: "Sign in with X again once so we can see your posts." };
  }
  if (!(await takeFetchSlot(memberId))) {
    return { ok: false, message: "Just checked. Try again in 30 seconds." };
  }
  return { token, handle: me.handle as string };
}

function xError(e: unknown): ShareResult {
  if (e instanceof XApiError) return { ok: false, message: e.message, reconnect: e.kind === "reconnect" };
  console.error("[x api]", e);
  return { ok: false, message: "Could not reach X. Try again in a minute." };
}

/** One click: read the member's newest own post (not a reply or repost) from X and share it. */
export async function shareLatestPost(note: string): Promise<ShareResult> {
  const session = await requireSession();
  const access = await xAccess(session.memberId);
  if (!("token" in access)) return access;

  try {
    const posts = await getRecentPosts(access.token, session.xUserId, { withReplies: false, max: 5 });
    const latest = posts[0];
    if (!latest) return { ok: false, message: "We found no posts on your X account yet. Post on X first." };
    return share(
      session.memberId,
      `https://x.com/${access.handle}/status/${latest.id}`,
      String(note ?? "") || null,
    );
  } catch (e) {
    return xError(e);
  }
}

/**
 * One click: read the member's recent replies on X and credit every one that answers a post in the queue
 * and has at least MIN_REPLY_WORDS words. 2 credited replies = 1 new post.
 */
export async function checkMyReplies(): Promise<ShareResult> {
  const session = await requireSession();
  const access = await xAccess(session.memberId);
  if (!("token" in access)) return access;

  let posts;
  try {
    posts = await getRecentPosts(access.token, session.xUserId, { withReplies: true, max: 10 });
  } catch (e) {
    return xError(e);
  }

  const replies = posts.filter((p) => p.replied_to);
  if (!replies.length) {
    return { ok: false, message: "No new replies found. Reply on X to a post in the queue, then check again." };
  }

  let counted = 0;
  let tooShort = 0;
  for (const r of replies) {
    if (wordCount(r.text) < MIN_REPLY_WORDS) {
      tooShort++;
      continue;
    }
    const { data, error } = await db().rpc("credit_reply", {
      p_member: session.memberId,
      p_x_reply_id: r.id,
      p_url: `https://x.com/${access.handle}/status/${r.id}`,
      p_target_x_post_id: r.replied_to,
      p_text: cleanText(r.text).slice(0, 1000),
    });
    if (error) console.error("[credit_reply]", error);
    else if (data) counted++;
  }

  const { data: me } = await db()
    .from("members")
    .select("credits, reply_progress")
    .eq("id", session.memberId)
    .single();

  if (counted) refresh();
  if (!counted) {
    return {
      ok: false,
      message: tooShort
        ? `No new replies counted. Replies need at least ${MIN_REPLY_WORDS} words, not counting @mentions and links.`
        : "No new replies counted. Only replies to posts in the queue count, once per post.",
    };
  }
  const plural = counted === 1 ? "reply" : "replies";
  return {
    ok: true,
    message:
      me && me.credits > 0 && me.reply_progress === 0
        ? `${counted} ${plural} counted. You can share a post now.`
        : `${counted} ${plural} counted. ${2 - (me?.reply_progress ?? 0)} more to your next post.`,
  };
}
