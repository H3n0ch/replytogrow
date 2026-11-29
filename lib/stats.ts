import "server-only";
import { cache } from "react";
import { db } from "@/lib/supabase";
import { hasDatabase } from "@/lib/env";
import { tierFor } from "@/lib/pricing";

/** Public numbers for the landing page, from the public_stats() function. */
export type PublicStats = { members: number; this_week: number; spots_left: number; avatars: string[] };

const EMPTY: PublicStats = { members: 0, this_week: 0, spots_left: tierFor(0).left ?? 0, avatars: [] };

/** Falls back to an empty club when the database is not set up or the migration has not run yet. */
export const getPublicStats = cache(async (): Promise<PublicStats> => {
  if (!hasDatabase()) return EMPTY;
  try {
    const { data, error } = await db().rpc("public_stats");
    if (error || !data) return EMPTY;
    const stats = { ...EMPTY, ...(data as Partial<PublicStats>) };
    // The free spots are counted here, from PRICE_TIERS, so the number never drifts from the price.
    const tier = tierFor(stats.members);
    return { ...stats, spots_left: tier.isFree ? (tier.left ?? 0) : 0 };
  } catch {
    return EMPTY;
  }
});

/** Price tier for the next member. Everyone with access uses up a free spot. */
export async function getCurrentTier() {
  return tierFor((await getPublicStats()).members);
}
