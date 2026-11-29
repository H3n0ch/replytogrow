"use server";

import { refresh } from "next/cache";
import { requireHost } from "@/lib/host";
import { db } from "@/lib/supabase";

/** Give a member free access (a comp). Paying members are marked paid by the webhook. */
export async function approveMember(memberId: string) {
  await requireHost();
  const { data: m } = await db().from("members").select("plan, paid_at").eq("id", memberId).maybeSingle();
  if (!m) return;
  await db()
    .from("members")
    .update({
      status: "active",
      paid: true,
      paid_at: m.paid_at ?? new Date().toISOString(),
      plan: m.plan ?? "founding",
    })
    .eq("id", memberId);
  refresh();
}

/** Pause, ban or reactivate. Does not change whether the member has paid. */
export async function setMemberStatus(memberId: string, status: "active" | "paused" | "banned" | "pending") {
  const host = await requireHost();
  if (memberId === host.id) return;
  await db().from("members").update({ status }).eq("id", memberId);
  if (status === "banned") await db().from("posts").update({ hidden: true }).eq("member_id", memberId);
  refresh();
}

export async function togglePostHidden(postId: string, hidden: boolean) {
  await requireHost();
  await db().from("posts").update({ hidden }).eq("id", postId);
  refresh();
}
