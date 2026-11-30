import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_COOKIE, exchangeCode } from "@/lib/x/oauth";
import { getMe, largeAvatar } from "@/lib/x/api";
import { saveTokens } from "@/lib/x/tokens";
import {
  SESSION_COOKIE,
  cookieBase,
  createSessionToken,
  sessionMaxAge,
  verifyToken,
} from "@/lib/session";
import { db } from "@/lib/supabase";
import { env } from "@/lib/env";
import { homePath } from "@/lib/member";

function fail(req: NextRequest, reason: string) {
  const res = NextResponse.redirect(new URL(`/?login_error=${encodeURIComponent(reason)}`, req.url));
  res.cookies.delete(OAUTH_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  if (params.get("error")) return fail(req, "denied");

  const code = params.get("code");
  const state = params.get("state");
  const saved = await verifyToken<{ verifier: string; state: string }>(
    req.cookies.get(OAUTH_COOKIE)?.value,
  );
  if (!code || !state || !saved || saved.state !== state) return fail(req, "state");

  try {
    const token = await exchangeCode(code, saved.verifier);
    const me = await getMe(token.access_token);
    const isHost = Boolean(env().X_HOST_USER_ID) && me.id === env().X_HOST_USER_ID;

    // Upsert public profile fields only; paid/status/plan are never overwritten here.
    const now = new Date().toISOString();
    const bio = me.description?.trim();
    const { data: member, error } = await db()
      .from("members")
      .upsert(
        {
          x_user_id: me.id,
          handle: me.username,
          name: me.name,
          avatar_url: largeAvatar(me.profile_image_url),
          followers_count: me.public_metrics?.followers_count ?? null,
          is_premium: Boolean(me.verified_type && me.verified_type !== "none"),
          is_host: isHost,
          // Only when X has a bio, so an empty X bio does not wipe an existing one.
          ...(bio ? { bio } : {}),
          last_login_at: now,
          last_active_at: now,
        },
        { onConflict: "x_user_id" },
      )
      .select("id, handle, status, paid, niches")
      .single();
    if (error || !member) throw error ?? new Error("member upsert returned nothing");

    // Kept (encrypted) for "Share my latest post" and "Check my replies".
    await saveTokens(member.id, token);

    // The host never pays.
    if (isHost && (!member.paid || member.status === "pending")) {
      await db()
        .from("members")
        .update({ status: "active", plan: "founding", paid: true, paid_at: now })
        .eq("id", member.id);
      member.paid = true;
      member.status = "active";
    }

    const res = NextResponse.redirect(new URL(homePath(member), req.url));
    res.cookies.delete(OAUTH_COOKIE);
    res.cookies.set(
      SESSION_COOKIE,
      await createSessionToken({ memberId: member.id, xUserId: me.id, handle: member.handle }),
      { ...cookieBase, maxAge: sessionMaxAge },
    );
    return res;
  } catch (e) {
    console.error("[auth/x/callback]", e);
    return fail(req, "x");
  }
}
