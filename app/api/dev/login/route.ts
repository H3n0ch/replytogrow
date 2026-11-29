import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, cookieBase, createSessionToken, sessionMaxAge } from "@/lib/session";
import { db } from "@/lib/supabase";
import { homePath } from "@/lib/member";

/**
 * Development only: sign in as any member without X, to walk through the journey with test accounts.
 * Returns 404 in production.
 */
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV === "production") return new NextResponse(null, { status: 404 });

  const handle = req.nextUrl.searchParams.get("handle") ?? "";
  const { data: m } = await db()
    .from("members")
    .select("id, x_user_id, handle, paid, status, niches")
    .eq("handle", handle)
    .maybeSingle();
  if (!m) return NextResponse.redirect(new URL("/dev?error=not_found", req.url));

  const res = NextResponse.redirect(new URL(homePath(m), req.url));
  res.cookies.set(
    SESSION_COOKIE,
    await createSessionToken({ memberId: m.id, xUserId: m.x_user_id, handle: m.handle }),
    { ...cookieBase, maxAge: sessionMaxAge },
  );
  return res;
}
