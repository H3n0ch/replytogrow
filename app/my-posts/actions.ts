"use server";

import { refresh } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { canonicalUrl, getPost, parsePostId } from "@/lib/x/syndication";
import { QUEUE_WINDOW_H } from "@/lib/queue";
import { notifyCircle } from "@/lib/circle";

export type ActionResult = { ok: boolean; message: string };

const MAX_ACTIVE_POSTS = 3;

export async function submitPost(url: string): Promise<ActionResult> {
  const session = await requireSession();
  const { data: me } = await db().from("members").select("id, handle, status").eq("id", session.memberId).maybeSingle();
  if (!me) return { ok: false, message: "Please sign in again." };
  if (me.status !== "active") return { ok: false, message: "You can add posts once your seat is approved." };

  const id = parsePostId(url);
  if (!id) return { ok: false, message: "That is not a link to a post on X." };

  const { data: existing } = await db().from("posts").select("id").eq("x_post_id", id).maybeSingle();
  if (existing) return { ok: false, message: "You already added this post." };

  const since = new Date(Date.now() - QUEUE_WINDOW_H * 60 * 60 * 1000).toISOString();
  const { count } = await db()
    .from("posts")
    .select("id", { count: "exact", head: true })
    .eq("member_id", me.id)
    .eq("hidden", false)
    .gte("posted_at", since);
  if ((count ?? 0) >= MAX_ACTIVE_POSTS) {
    return { ok: false, message: `You already have ${MAX_ACTIVE_POSTS} active posts. Remove one or wait a day.` };
  }

  const lookup = await getPost(id);
  if (!lookup.ok) {
    return {
      ok: false,
      message: lookup.reason === "not_found" ? "We could not find that post. Is it deleted or protected?" : "Could not verify yet, try again in a minute.",
    };
  }
  const p = lookup.post;
  if (p.authorHandle.toLowerCase() !== me.handle.toLowerCase()) {
    return { ok: false, message: `That post is by @${p.authorHandle}. You can only add your own posts.` };
  }
  if (p.inReplyToId) return { ok: false, message: "That is a reply. Add your own original posts." };
  if (Date.now() - new Date(p.createdAt).getTime() > QUEUE_WINDOW_H * 60 * 60 * 1000) {
    return { ok: false, message: `That post is older than ${QUEUE_WINDOW_H} hours. Add something fresh.` };
  }

  const postUrl = canonicalUrl(p.authorHandle, id);
  const { error } = await db().from("posts").insert({
    member_id: me.id,
    x_post_id: id,
    url: postUrl,
    text: p.text,
    posted_at: p.createdAt,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, message: "You already added this post." };
    console.error("[submitPost]", error);
    return { ok: false, message: "Could not save the post. Please try again." };
  }
  await notifyCircle(me.id, { url: postUrl, text: p.text });
  refresh();
  return { ok: true, message: "Shared. Your circle sees it now." };
}

export async function removePost(postId: string) {
  const session = await requireSession();
  await db().from("posts").update({ hidden: true }).eq("id", postId).eq("member_id", session.memberId);
  refresh();
}

/** Host only: mark one of the host's posts as today's daily thread (worth double). */
export async function toggleDailyThread(postId: string) {
  const session = await requireSession();
  const { data: me } = await db().from("members").select("is_host").eq("id", session.memberId).maybeSingle();
  if (!me?.is_host) return;
  const { data: post } = await db().from("posts").select("is_daily_thread").eq("id", postId).eq("member_id", session.memberId).maybeSingle();
  if (!post) return;
  if (!post.is_daily_thread) {
    await db().from("posts").update({ is_daily_thread: false }).eq("member_id", session.memberId).eq("is_daily_thread", true);
  }
  await db().from("posts").update({ is_daily_thread: !post.is_daily_thread }).eq("id", postId);
  refresh();
}
