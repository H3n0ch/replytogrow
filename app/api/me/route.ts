import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { hasAccess } from "@/lib/member";

/** Polled by the "Confirming payment" screen until the webhook has marked the member as paid. */
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ paid: false }, { status: 401 });
  const { data } = await db().from("members").select("paid, status").eq("id", session.memberId).maybeSingle();
  return NextResponse.json(
    { paid: Boolean(data && hasAccess(data)) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
