import { NextResponse, type NextRequest } from "next/server";

// Cheap presence check only. The JWT is verified in pages and route handlers.
export function proxy(req: NextRequest) {
  if (!req.cookies.has("rtg_session")) {
    return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/discover/:path*", "/matches/:path*", "/queue/:path*", "/my-posts/:path*", "/settings/:path*", "/onboarding/:path*", "/admin/:path*"],
};
