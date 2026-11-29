import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

export const SESSION_COOKIE = "rtg_session";
const SESSION_DAYS = 30;

export type Session = { memberId: string; xUserId: string; handle: string };

function key() {
  return new TextEncoder().encode(env().SESSION_SECRET);
}

/** Sign any small payload (used for the session and the short-lived OAuth cookie). */
export async function signToken(payload: Record<string, unknown>, expiresIn: string) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(key());
}

export async function verifyToken<T>(token: string | undefined): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload as T;
  } catch {
    return null;
  }
}

export const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function createSessionToken(s: Session) {
  return signToken(s, `${SESSION_DAYS}d`);
}

export const sessionMaxAge = SESSION_DAYS * 24 * 60 * 60;

/** Read the session in server components and route handlers. */
export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const data = await verifyToken<Session>(store.get(SESSION_COOKIE)?.value);
  if (!data?.memberId) return null;
  return { memberId: data.memberId, xUserId: data.xUserId, handle: data.handle };
}

export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/");
  return s;
}
