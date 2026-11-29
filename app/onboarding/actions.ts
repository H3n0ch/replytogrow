"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { MAX_NICHES, MIN_NICHES, NICHES } from "@/lib/profile";
import { hasAccess } from "@/lib/member";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";

const nichesSchema = z.array(z.enum(NICHES)).min(MIN_NICHES).max(MAX_NICHES);

export type SaveResult = { ok: false; message: string };

/** Onboarding step 1: save 1 to 3 niches, then on to the pay step (or back to swiping for members). */
export async function saveNiches(input: string[]): Promise<SaveResult | void> {
  const session = await requireSession();
  const parsed = nichesSchema.safeParse([...new Set(input)]);
  if (!parsed.success) return { ok: false, message: `Pick ${MIN_NICHES} to ${MAX_NICHES} niches.` };

  const { data: current } = await db()
    .from("members")
    .select("onboarded_at, paid, status")
    .eq("id", session.memberId)
    .maybeSingle();
  if (!current) redirect("/");

  const { error } = await db()
    .from("members")
    .update({
      niches: parsed.data,
      niche: parsed.data[0],
      onboarded_at: current.onboarded_at ?? new Date().toISOString(),
      last_active_at: new Date().toISOString(),
    })
    .eq("id", session.memberId);
  if (error) {
    console.error("[saveNiches]", error);
    return { ok: false, message: "Could not save your niches. Please try again." };
  }
  redirect(hasAccess(current) ? "/swipe" : "/onboarding/pay");
}
