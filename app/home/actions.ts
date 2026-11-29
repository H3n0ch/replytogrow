"use server";

import { refresh } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";

export type ShareResult = { ok: boolean; message: string };

/**
 * Share one of your own X posts with your network.
 * The share_post() database function enforces the rules (member, own post, one per 24 hours, not shared before)
 * and its message is shown to the member as is.
 */
export async function sharePost(url: string, note: string): Promise<ShareResult> {
  const session = await requireSession();
  const { error } = await db().rpc("share_post", {
    p_member: session.memberId,
    p_url: String(url ?? "").slice(0, 500),
    p_note: String(note ?? "").slice(0, 500) || null,
  });
  if (error) {
    // P0001 = raised on purpose by the function, with a message meant for the member.
    if (error.code === "P0001") return { ok: false, message: error.message };
    console.error("[sharePost]", error);
    return { ok: false, message: "Could not share the post. Please try again." };
  }
  refresh();
  return { ok: true, message: "Shared. Your network sees it now." };
}
