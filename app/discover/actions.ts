"use server";

import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";

export type SwipeResult =
  | { ok: true; matched: boolean }
  | { ok: false; message: string };

/** Like or skip a founder. A like that is returned becomes a match. */
export async function swipe(targetId: string, like: boolean): Promise<SwipeResult> {
  const session = await requireSession();
  const meId = session.memberId;
  if (targetId === meId) return { ok: false, message: "That is you." };

  const { data: me } = await db().from("members").select("id, status, onboarded_at").eq("id", meId).maybeSingle();
  if (!me || me.status === "banned" || me.status === "paused") return { ok: false, message: "Your account cannot match right now." };
  if (!me.onboarded_at) return { ok: false, message: "Finish your card first." };

  const { data: target } = await db()
    .from("members")
    .select("id")
    .eq("id", targetId)
    .not("onboarded_at", "is", null)
    .in("status", ["pending", "active"])
    .maybeSingle();
  if (!target) return { ok: false, message: "This founder is no longer available." };

  const { data, error } = await db().rpc("swipe", { p_from: meId, p_to: targetId, p_like: like });
  if (error) return { ok: false, message: "Could not save that. Try again." };
  if (data) {
    // I just saw the match screen, so only the other member gets the "new match" badge.
    const iAmA = meId < targetId; // matches.member_a is always the smaller uuid
    await db()
      .from("matches")
      .update(iAmA ? { a_seen_at: new Date().toISOString() } : { b_seen_at: new Date().toISOString() })
      .eq("id", data as string);
  }
  return { ok: true, matched: Boolean(data) };
}

/** The member followed or skipped the host's "Your guide" card: never show it again. */
export async function dismissGuide(): Promise<void> {
  const session = await requireSession();
  await db().from("members").update({ guide_seen_at: new Date().toISOString() }).eq("id", session.memberId);
}
