import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

export const OAUTH_COOKIE = "rtg_oauth";
// Read only, minimal scopes: /2/users/me needs tweet.read + users.read. No tokens are stored,
// so offline.access (a refresh token) is not requested.
export const SCOPES = ["tweet.read", "users.read"];

const AUTHORIZE_URL = "https://x.com/i/oauth2/authorize";
const TOKEN_URL = "https://api.x.com/2/oauth2/token";

const b64url = (buf: Buffer) => buf.toString("base64url");

export function createPkce() {
  const verifier = b64url(randomBytes(48));
  const challenge = b64url(createHash("sha256").update(verifier).digest());
  const state = b64url(randomBytes(24));
  return { verifier, challenge, state };
}

export function redirectUri() {
  return `${env().NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api/auth/x/callback`;
}

export function buildAuthorizeUrl(challenge: string, state: string) {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", env().X_CLIENT_ID);
  url.searchParams.set("redirect_uri", redirectUri());
  url.searchParams.set("scope", SCOPES.join(" "));
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", challenge);
  url.searchParams.set("code_challenge_method", "S256");
  return url.toString();
}

export type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
  token_type: string;
};

/** Exchange the authorization code. Confidential client: Basic auth with id and secret. */
export async function exchangeCode(code: string, verifier: string): Promise<TokenResponse> {
  const { X_CLIENT_ID, X_CLIENT_SECRET } = env();
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(`${X_CLIENT_ID}:${X_CLIENT_SECRET}`).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri(),
      code_verifier: verifier,
      client_id: X_CLIENT_ID,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`X token exchange failed (${res.status}): ${await res.text()}`);
  return res.json();
}
