import "server-only";

export type XMe = {
  id: string;
  name: string;
  username: string;
  description?: string;
  profile_image_url?: string;
  verified_type?: string;
  public_metrics?: { followers_count: number; following_count: number; tweet_count: number };
};

export async function getMe(accessToken: string): Promise<XMe> {
  const res = await fetch(
    "https://api.x.com/2/users/me?user.fields=description,profile_image_url,public_metrics,verified_type",
    { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" },
  );
  if (!res.ok) throw new Error(`X /2/users/me failed (${res.status}): ${await res.text()}`);
  const json = (await res.json()) as { data?: XMe };
  if (!json.data) throw new Error("X /2/users/me returned no data");
  return json.data;
}

/** X returns a 48px avatar ("_normal"); swap for the 400px version. */
export function largeAvatar(url?: string | null) {
  return url ? url.replace("_normal.", "_400x400.") : null;
}

/** An X API call that failed in a way the member should hear about. */
export class XApiError extends Error {
  constructor(
    public kind: "reconnect" | "busy" | "failed",
    message: string,
  ) {
    super(message);
  }
}

export type XPost = {
  id: string;
  text: string;
  created_at?: string;
  /** Id of the post this one replies to, if it is a reply. */
  replied_to: string | null;
};

type RawPost = {
  id: string;
  text: string;
  created_at?: string;
  referenced_tweets?: { type: string; id: string }[];
};

/**
 * The member's own most recent posts, newest first (pay-per-use: ~$0.001 per post returned).
 * withReplies: false leaves replies and reposts out (for sharing); true keeps replies (for reply credits).
 */
export async function getRecentPosts(
  accessToken: string,
  xUserId: string,
  { withReplies, max }: { withReplies: boolean; max: number },
): Promise<XPost[]> {
  const url = new URL(`https://api.x.com/2/users/${xUserId}/tweets`);
  url.searchParams.set("max_results", String(Math.min(100, Math.max(5, max))));
  url.searchParams.set("exclude", withReplies ? "retweets" : "retweets,replies");
  url.searchParams.set("tweet.fields", "created_at,referenced_tweets");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });

  if (res.status === 401 || res.status === 403) {
    throw new XApiError("reconnect", "Please sign in with X again so we can see your posts.");
  }
  if (res.status === 429) throw new XApiError("busy", "X is busy right now. Try again in a minute.");
  if (!res.ok) {
    // 402 = the app's pay-per-use credits ran out. Top up in the X Developer Console.
    console.error(`[x api] /users/:id/tweets failed (${res.status}): ${await res.text()}`);
    throw new XApiError("failed", "Could not reach X. Try again in a minute.");
  }

  const json = (await res.json()) as { data?: RawPost[] };
  return (json.data ?? []).map((p) => ({
    id: p.id,
    text: p.text,
    created_at: p.created_at,
    replied_to: p.referenced_tweets?.find((r) => r.type === "replied_to")?.id ?? null,
  }));
}

/** Text without @mentions and links, for the "at least N words" check. */
export function cleanText(text: string) {
  return text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/(^|\s)@[A-Za-z0-9_]{1,15}/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordCount(text: string) {
  const t = cleanText(text);
  return t ? t.split(" ").length : 0;
}
