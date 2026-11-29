import "server-only";
import { db } from "@/lib/supabase";
import { env } from "@/lib/env";
import { getCircleIds } from "@/lib/matches";

/**
 * A member shared a new post: tell their circle.
 * In the app the post shows up right away (circle rows + header badge read it from the posts table).
 * Email goes out only when RESEND_API_KEY and EMAIL_FROM are set, at most once per recipient, per poster, per day.
 * Never throws: notifying must not break sharing the post.
 */
export async function notifyCircle(posterId: string, post: { url: string; text: string | null }) {
  try {
    const { RESEND_API_KEY, EMAIL_FROM, NEXT_PUBLIC_APP_URL } = env();
    if (!RESEND_API_KEY || !EMAIL_FROM) return;

    const circle = await getCircleIds(posterId);
    if (circle.length === 0) return;

    const [{ data: poster }, { data: people }] = await Promise.all([
      db().from("members").select("handle").eq("id", posterId).maybeSingle(),
      db().from("members").select("id, email").in("id", circle).in("status", ["pending", "active"]).not("email", "is", null),
    ]);
    if (!poster) return;

    const day = new Date().toISOString().slice(0, 10);
    const appUrl = NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    const preview = (post.text ?? "").replace(/\s+/g, " ").slice(0, 160);

    for (const person of people ?? []) {
      if (!person.email) continue;
      // Claim today's slot first; a duplicate key means this person was already emailed about this poster today.
      const { error: dup } = await db().from("email_log").insert({ member_id: person.id, partner_id: posterId, day });
      if (dup) continue;

      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: EMAIL_FROM,
          to: person.email,
          subject: `@${poster.handle} just posted. Reply while it's fresh`,
          text: [
            `@${poster.handle} from your circle just posted on X:`,
            "",
            preview ? `"${preview}${(post.text ?? "").length > 160 ? "…" : ""}"` : "",
            "",
            `Reply on X: ${post.url}`,
            `Then paste your reply link here: ${appUrl}/matches`,
            "",
            "Early replies help the most.",
          ].join("\n"),
        }),
        cache: "no-store",
      }).catch((e) => console.error("[notifyCircle] send failed", e));
    }
  } catch (e) {
    console.error("[notifyCircle]", e);
  }
}
