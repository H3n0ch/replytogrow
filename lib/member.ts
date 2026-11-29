import "server-only";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/session";
import { db, type Member } from "@/lib/supabase";

/** Session + fresh member row. Redirects to / when signed out or the member no longer exists. */
export async function requireMember(): Promise<Member> {
  const session = await requireSession();
  const { data } = await db().from("members").select("*").eq("id", session.memberId).maybeSingle();
  if (!data) redirect("/");
  return data as Member;
}

/** Paid and not paused or banned. The only state that opens /swipe and /home. */
export function hasAccess(m: Pick<Member, "paid" | "status">) {
  return Boolean(m.paid) && m.status === "active";
}

/** Where a signed-in member belongs right now. */
export function homePath(m: Pick<Member, "paid" | "status" | "niches">) {
  if (!m.niches?.length) return "/onboarding/niche";
  return hasAccess(m) ? "/home" : "/onboarding/pay";
}

/** For /swipe and /home. Everyone who has not paid goes to the pay step. */
export async function requirePaidMember(): Promise<Member> {
  const m = await requireMember();
  if (!hasAccess(m)) redirect("/onboarding/pay");
  return m;
}
