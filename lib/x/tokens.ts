import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "@/lib/env";
import { db } from "@/lib/supabase";
import { refreshTokens, type TokenResponse } from "@/lib/x/oauth";

/**
 * Each member's X OAuth tokens, saved at sign-in so the app can read their own recent posts later.
 * Encrypted with AES-256-GCM (X_TOKEN_KEY) before they reach the database.
 */

const REFRESH_MARGIN_MS = 2 * 60 * 1000;

export function tokensEnabled() {
  return Boolean(env().X_TOKEN_KEY);
}

function key() {
  return Buffer.from(env().X_TOKEN_KEY, "base64");
}

/** iv.tag.ciphertext, each base64url. */
function encrypt(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

function decrypt(box: string) {
  const [iv, tag, data] = box.split(".").map((p) => Buffer.from(p, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

function row(t: TokenResponse) {
  return {
    access_token_enc: encrypt(t.access_token),
    refresh_token_enc: t.refresh_token ? encrypt(t.refresh_token) : null,
    expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
    updated_at: new Date().toISOString(),
  };
}

/** Called at sign-in. Does nothing when X_TOKEN_KEY is not set. */
export async function saveTokens(memberId: string, t: TokenResponse) {
  if (!tokensEnabled()) return;
  const { error } = await db()
    .from("member_x_tokens")
    .upsert({ member_id: memberId, ...row(t) }, { onConflict: "member_id" });
  if (error) console.error("[x tokens] save failed", error);
}

type Saved = { access_token_enc: string; refresh_token_enc: string | null; expires_at: string };

async function load(memberId: string): Promise<Saved | null> {
  const { data } = await db()
    .from("member_x_tokens")
    .select("access_token_enc, refresh_token_enc, expires_at")
    .eq("member_id", memberId)
    .maybeSingle();
  return (data as Saved | null) ?? null;
}

/**
 * A valid access token, refreshed when it is about to expire. Null means the member has to sign in with X again.
 * X refresh tokens are single use, so when two requests refresh at once only the first save wins
 * (guarded on the old refresh token); the other re-reads and uses the winner's token.
 */
export async function getAccessToken(memberId: string): Promise<string | null> {
  if (!tokensEnabled()) return null;
  const saved = await load(memberId);
  if (!saved) return null;

  try {
    if (new Date(saved.expires_at).getTime() - Date.now() > REFRESH_MARGIN_MS) {
      return decrypt(saved.access_token_enc);
    }
    if (!saved.refresh_token_enc) return null;

    let fresh: TokenResponse;
    try {
      fresh = await refreshTokens(decrypt(saved.refresh_token_enc));
    } catch (e) {
      // Someone else may have refreshed first with the same token.
      const again = await load(memberId);
      if (again && again.refresh_token_enc !== saved.refresh_token_enc) {
        return decrypt(again.access_token_enc);
      }
      console.error("[x tokens] refresh failed", e);
      return null;
    }

    const { data } = await db()
      .from("member_x_tokens")
      .update(row(fresh))
      .eq("member_id", memberId)
      .eq("refresh_token_enc", saved.refresh_token_enc)
      .select("member_id");
    if (!data?.length) {
      const again = await load(memberId);
      return again ? decrypt(again.access_token_enc) : null;
    }
    return fresh.access_token;
  } catch (e) {
    console.error("[x tokens] unreadable token", e);
    return null;
  }
}

/**
 * At most one X API read per member every 30 seconds, so repeated clicks cannot run up the API bill.
 * Returns false when the member has to wait.
 */
export async function takeFetchSlot(memberId: string): Promise<boolean> {
  const cutoff = new Date(Date.now() - 30_000).toISOString();
  const { data } = await db()
    .from("member_x_tokens")
    .update({ last_x_fetch_at: new Date().toISOString() })
    .eq("member_id", memberId)
    .or(`last_x_fetch_at.is.null,last_x_fetch_at.lt.${cutoff}`)
    .select("member_id");
  return Boolean(data?.length);
}
