"use server";

import { refresh } from "next/cache";
import { requireSession } from "@/lib/session";
import { db } from "@/lib/supabase";

/**
 * Follow each other, confirmed by hand (free, no X API):
 * the follower taps "I followed" (claim), the person they followed confirms it.
 * Order: the member who tapped Match first (initiator) follows first.
 */

export type FollowResult = { ok: boolean; message: string };

type MatchRow = {
  id: string;
  member_a: string;
  member_b: string;
  initiator: string | null;
  a_followed_at: string | null;
  b_followed_at: string | null;
  a_follow_claimed_at: string | null;
  b_follow_claimed_at: string | null;
  expires_at: string;
};

async function loadMatch(matchId: string, meId: string) {
  const { data } = await db()
    .from("matches")
    .select("id, member_a, member_b, initiator, a_followed_at, b_followed_at, a_follow_claimed_at, b_follow_claimed_at, expires_at")
    .eq("id", matchId)
    .maybeSingle();
  const m = data as MatchRow | null;
  if (!m || (m.member_a !== meId && m.member_b !== meId)) return null;
  return m;
}

/** "I followed": I followed my match on X. Waits for them to confirm. */
export async function claimFollow(matchId: string): Promise<FollowResult> {
  const { memberId: meId } = await requireSession();
  const m = await loadMatch(matchId, meId);
  if (!m) return { ok: false, message: "Match not found." };

  const iAmA = m.member_a === meId;
  if (iAmA ? m.a_followed_at : m.b_followed_at) return { ok: true, message: "Already confirmed." };
  if (new Date(m.expires_at).getTime() < Date.now()) return { ok: false, message: "This match has expired." };

  const initiatorFollowed = m.initiator === m.member_a ? m.a_followed_at : m.b_followed_at;
  if (m.initiator && m.initiator !== meId && !initiatorFollowed) {
    return { ok: false, message: "They tapped Match first, so they follow first. You follow back after that." };
  }

  await db()
    .from("matches")
    .update(iAmA ? { a_follow_claimed_at: new Date().toISOString() } : { b_follow_claimed_at: new Date().toISOString() })
    .eq("id", m.id);
  refresh();
  return { ok: true, message: "Saved. They confirm it when they see your follow." };
}

/**
 * The person who was followed answers the claim: yes confirms the follow, no clears the claim
 * so the follower is asked again.
 */
export async function confirmFollow(matchId: string, yes: boolean): Promise<FollowResult> {
  const { memberId: meId } = await requireSession();
  const m = await loadMatch(matchId, meId);
  if (!m) return { ok: false, message: "Match not found." };

  const theyAreA = m.member_a !== meId;
  const theirClaim = theyAreA ? m.a_follow_claimed_at : m.b_follow_claimed_at;
  const theirFollow = theyAreA ? m.a_followed_at : m.b_followed_at;
  if (theirFollow) return { ok: true, message: "Already confirmed." };
  if (!theirClaim) return { ok: false, message: "They haven't said they followed you yet." };

  await db()
    .from("matches")
    .update(
      yes
        ? theyAreA
          ? { a_followed_at: new Date().toISOString() }
          : { b_followed_at: new Date().toISOString() }
        : theyAreA
          ? { a_follow_claimed_at: null }
          : { b_follow_claimed_at: null },
    )
    .eq("id", m.id);
  refresh();
  return yes
    ? { ok: true, message: "Confirmed." }
    : { ok: true, message: "Okay, they'll be asked to follow again." };
}
