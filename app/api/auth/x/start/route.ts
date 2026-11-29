import { NextResponse } from "next/server";
import { OAUTH_COOKIE, buildAuthorizeUrl, createPkce } from "@/lib/x/oauth";
import { cookieBase, signToken } from "@/lib/session";

export async function GET() {
  const { verifier, challenge, state } = createPkce();
  const res = NextResponse.redirect(buildAuthorizeUrl(challenge, state));
  res.cookies.set(OAUTH_COOKIE, await signToken({ verifier, state }, "10m"), {
    ...cookieBase,
    maxAge: 600,
  });
  return res;
}
