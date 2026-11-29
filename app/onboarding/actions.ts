"use server";

import { redirect } from "next/navigation";
import { cardSchema, type CardInput } from "@/lib/profile";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";

export type SaveResult = { ok: false; errors: Record<string, string> };

export async function saveCard(input: CardInput): Promise<SaveResult | void> {
  const session = await requireSession();
  const parsed = cardSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      errors[key] ??= issue.message;
    }
    return { ok: false, errors };
  }
  const c = parsed.data;

  const { data: current } = await db()
    .from("members")
    .select("onboarded_at")
    .eq("id", session.memberId)
    .maybeSingle();

  const { error } = await db()
    .from("members")
    .update({
      email: c.email,
      niches: c.niches,
      niche: c.niches[0],
      display_name: c.displayName,
      one_liner: c.oneLiner,
      website: c.website,
      stage: c.stage,
      bio: c.bio,
      looking_for: c.lookingFor,
      onboarded_at: current?.onboarded_at ?? new Date().toISOString(),
    })
    .eq("id", session.memberId);

  if (error) {
    console.error("[saveCard]", error);
    return { ok: false, errors: { form: "Could not save your card. Please try again." } };
  }
  redirect(current?.onboarded_at ? "/onboarding" : "/onboarding?step=live");
}
