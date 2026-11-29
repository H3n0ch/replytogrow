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
