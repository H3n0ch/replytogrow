"use server";

import { z } from "zod";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { markMatchesSeen } from "@/lib/network";

export type SwipeResult = { ok: true; matched: boolean } | { ok: false; message: string };

/**
 * Like or skip a founder. A like that is returned becomes a match.
 * The swipe() database function checks that both sides are paying members.
 */
export async function swipe(targetId: string, like: boolean): Promise<SwipeResult> {
  const session = await requireSession();
  if (!z.string().uuid().safeParse(targetId).success || targetId === session.memberId) {
    return { ok: false, message: "This founder is no longer available." };
  }

  const { data, error } = await db().rpc("swipe", { p_from: session.memberId, p_to: targetId, p_like: Boolean(like) });
  if (error) {
    // P0001 = raised on purpose by the function, with a message meant for the member.
    if (error.code !== "P0001") console.error("[swipe]", error);
    return { ok: false, message: error.code === "P0001" ? error.message : "Could not save that. Try again." };
  }
  // I see the match screen right now, so only the other member gets the "new match" badge.
  if (data) await markMatchesSeen(session.memberId, data as string);
  return { ok: true, matched: Boolean(data) };
}
