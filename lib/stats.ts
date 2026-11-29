import "server-only";
import { db } from "@/lib/supabase";
import { hasDatabase } from "@/lib/env";
import { tierFor } from "@/lib/pricing";

/** Public stats for the landing page. Every function falls back safely when the DB is not set up. */

/** Successful, not refunded payments. Each one uses up a spot in the current price tier. */
export async function getPaidCount(): Promise<number> {
  if (!hasDatabase()) return 0;
  try {
    const { count } = await db()
      .from("payments")
      .select("id", { count: "exact", head: true })
      .is("refunded_at", null);
    return count ?? 0;
  } catch {
    return 0;
  }
}

export async function getCurrentTier() {
  return tierFor(await getPaidCount());
}

export type PublicMember = { handle: string; name: string | null; avatar_url: string | null };

export async function getRecentMembers(limit = 16): Promise<PublicMember[]> {
  if (!hasDatabase()) return [];
  try {
    const { data } = await db()
      .from("members")
      .select("handle, name, avatar_url")
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(limit);
    return data ?? [];
  } catch {
    return [];
  }
}

/** Monday 00:00 UTC of the current week. */
export function weekStartUtc(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d;
}

export type LeaderRow = PublicMember & { points: number };

export async function getWeeklyLeaders(limit = 5): Promise<LeaderRow[]> {
  if (!hasDatabase()) return [];
  try {
    const { data } = await db()
      .from("point_events")
      .select("points, members!inner(handle, name, avatar_url, status)")
      .gte("created_at", weekStartUtc().toISOString())
      .eq("members.status", "active");
    const totals = new Map<string, LeaderRow>();
    for (const row of (data ?? []) as unknown as {
      points: number;
      members: PublicMember;
    }[]) {
      const m = row.members;
      const cur = totals.get(m.handle) ?? { ...m, points: 0 };
      cur.points += row.points;
      totals.set(m.handle, cur);
    }
    return [...totals.values()]
      .filter((r) => r.points > 0)
      .sort((a, b) => b.points - a.points)
      .slice(0, limit);
  } catch {
    return [];
  }
}
