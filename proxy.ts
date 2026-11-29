import { NextResponse, type NextRequest } from "next/server";

// Cheap presence check only. The JWT is verified in pages and route handlers,
// and the paid check for /swipe and /home happens there too (lib/member.ts).
export function proxy(req: NextRequest) {
  if (!req.cookies.has("rtg_session")) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/swipe/:path*", "/home/:path*", "/network/:path*", "/settings/:path*", "/onboarding/:path*", "/admin/:path*"],
};
