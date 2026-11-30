import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

let client: SupabaseClient | null = null;

/** Service-role client. Server only, bypasses RLS. Never expose to the browser. */
export function db() {
  if (client) return client;
  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = env();
  client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export type Member = {
  id: string;
  x_user_id: string;
  handle: string;
  name: string | null;
  avatar_url: string | null;
  followers_count: number | null;
  is_premium: boolean;
  niche: string | null;
  bio: string | null;
  follows_host: boolean;
  plan: "founding" | "lifetime" | null;
  status: "pending" | "active" | "paused" | "banned";
  is_host: boolean;
  created_at: string;
  email: string | null;
  display_name: string | null;
  niches: string[];
  one_liner: string | null;
  website: string | null;
  stage: "idea" | "building" | "launched" | "revenue" | null;
  looking_for: string[];
  onboarded_at: string | null;
  /** Set by the payment webhook (or the host, for a free seat). Never by the member. */
  paid: boolean;
  paid_at: string | null;
  /** When the member agreed at checkout that access starts immediately (EU withdrawal waiver). */
  withdrawal_waiver_at: string | null;
  last_active_at: string | null;
  /** Posts the member can share now. 2 verified replies earn 1. */
  credits: number;
  /** Verified replies toward the next credit (0 or 1). */
  reply_progress: number;
};
