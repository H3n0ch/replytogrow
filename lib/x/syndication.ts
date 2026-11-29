import "server-only";
import { db } from "@/lib/supabase";

/**
 * Free post lookup through X's public embed endpoint (the one embedded tweets use).
 * Unofficial: X can change it any time, so every successful result is cached in
 * syndication_cache and never fetched again. Swap fetchFromX for the paid API later if needed.
 */

export type SyndicatedPost = {
  id: string;
  text: string;
  authorHandle: string;
  authorName: string | null;
  inReplyToId: string | null;
  createdAt: string;
};

/** Pull the numeric post id out of an x.com / twitter.com status link. */
export function parsePostId(input: string): string | null {
  const s = input.trim();
  const m = s.match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/status(?:es)?\/(\d{5,25})/i);
  return m?.[1] ?? null;
}

export function canonicalUrl(handle: string, id: string) {
  return `https://x.com/${handle}/status/${id}`;
}

/** Token the embed widget uses (same formula as Vercel's react-tweet). */
function embedToken(id: string) {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
}

type RawPost = {
  __typename?: string;
  id_str?: string;
  text?: string;
  created_at?: string;
  in_reply_to_status_id_str?: string;
  user?: { screen_name?: string; name?: string };
};

let loggedOnce = false;

async function fetchFromX(id: string): Promise<RawPost | null> {
  const url = `https://cdn.syndication.twimg.com/tweet-result?id=${id}&lang=en&token=${embedToken(id)}`;
  const res = await fetch(url, { cache: "no-store", headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const text = await res.text();
  if (!text) return null;
  const json = JSON.parse(text) as RawPost;
  if (!loggedOnce) {
    // Logged once per server start so the field names can be checked against a real reply.
    console.log("[syndication] sample payload", JSON.stringify(json).slice(0, 2000));
    loggedOnce = true;
  }
  return json;
}

function normalize(raw: RawPost): SyndicatedPost | null {
  if (raw.__typename === "TweetTombstone" || !raw.id_str || !raw.user?.screen_name) return null;
  return {
    id: raw.id_str,
    text: raw.text ?? "",
    authorHandle: raw.user.screen_name,
    authorName: raw.user.name ?? null,
    inReplyToId: raw.in_reply_to_status_id_str ?? null,
    createdAt: raw.created_at ?? new Date().toISOString(),
  };
}

export type LookupResult =
  | { ok: true; post: SyndicatedPost }
  | { ok: false; reason: "not_found" | "unavailable" };

/** Cached lookup. Failures are not cached, so a fresh post can be retried a minute later. */
export async function getPost(id: string): Promise<LookupResult> {
  const { data: cached } = await db().from("syndication_cache").select("payload").eq("x_post_id", id).maybeSingle();
  if (cached) {
    const post = normalize(cached.payload as RawPost);
    return post ? { ok: true, post } : { ok: false, reason: "not_found" };
  }

  let raw: RawPost | null;
  try {
    raw = await fetchFromX(id);
  } catch (e) {
    console.error("[syndication] fetch failed", id, e);
    return { ok: false, reason: "unavailable" };
  }
  const post = raw ? normalize(raw) : null;
  if (!raw || !post) return { ok: false, reason: raw ? "not_found" : "unavailable" };

  await db().from("syndication_cache").upsert({ x_post_id: id, payload: raw });
  return { ok: true, post };
}

/** Reply text without @mentions and links, used for the length check. */
export function cleanText(text: string) {
  return text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/(^|\s)@[A-Za-z0-9_]{1,15}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
