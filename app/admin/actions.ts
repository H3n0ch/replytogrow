"use server";

import { refresh } from "next/cache";
import { requireHost } from "@/lib/host";
import { db } from "@/lib/supabase";

/** Approve a pending member by hand. Paid members are activated by the webhook; this gives free access (a comp). */
export async function approveMember(memberId: string) {
  await requireHost();
  const { data: m } = await db().from("members").select("plan").eq("id", memberId).maybeSingle();
  if (!m) return;
  await db().from("members").update({ status: "active", plan: m.plan ?? "founding" }).eq("id", memberId);
  refresh();
}

export async function setMemberStatus(memberId: string, status: "active" | "paused" | "banned" | "pending") {
  const host = await requireHost();
  if (memberId === host.id) return;
  await db().from("members").update({ status }).eq("id", memberId);
  if (status === "banned") await db().from("posts").update({ hidden: true }).eq("member_id", memberId);
  refresh();
}

export async function approveReply(replyId: string) {
  await requireHost();
  const { error } = await db().rpc("approve_reply", { p_reply_id: replyId });
  if (error) console.error("[approveReply]", error);
  refresh();
}

export async function rejectReply(replyId: string, formData: FormData) {
  await requireHost();
  const reason = String(formData.get("reason") ?? "").trim() || "Not a genuine, specific reply.";
  await db()
    .from("replies")
    .update({ status: "rejected", reject_reason: reason.slice(0, 300) })
    .eq("id", replyId)
    .eq("status", "pending");
  refresh();
}

export async function togglePostHidden(postId: string, hidden: boolean) {
  await requireHost();
  await db().from("posts").update({ hidden }).eq("id", postId);
  refresh();
}

export async function adjustPoints(memberId: string, formData: FormData) {
  await requireHost();
  const points = Math.trunc(Number(formData.get("points")));
  if (!Number.isFinite(points) || points === 0 || Math.abs(points) > 1000) return;
  await db().rpc("adjust_points", {
    p_member_id: memberId,
    p_points: points,
    p_reason: points > 0 ? "bonus" : "penalty",
  });
  refresh();
}
