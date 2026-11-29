import "server-only";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/member";
import type { Member } from "@/lib/supabase";

/** Host-only pages and actions. Everyone else gets a 404. */
export async function requireHost(): Promise<Member> {
  const m = await requireMember();
  if (!m.is_host) notFound();
  return m;
}
