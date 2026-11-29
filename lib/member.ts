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

/** For pages only active members may use (queue, my posts). */
export async function requireActiveMember(): Promise<Member> {
  const m = await requireMember();
  if (m.status !== "active") redirect("/onboarding");
  return m;
}
