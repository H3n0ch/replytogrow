const appUrl = () => (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

export function publicCardUrl(handle: string) {
  return `${appUrl()}/u/${handle}`;
}

/** X post intent with prefilled text. Nothing is posted until the member clicks Post on X. */
export function shareCardUrl(handle: string) {
  const text =
    "I just joined Reply to Grow: founders replying to founders on X. No bots, no follow trains, just real replies.\n\nHere is my card:";
  const u = new URL("https://x.com/intent/post");
  u.searchParams.set("text", text);
  u.searchParams.set("url", publicCardUrl(handle));
  return u.toString();
}

/** Opens X's own follow dialog. The member clicks Follow on X; the app never follows for anyone. */
export function followIntentUrl(handle: string) {
  return `https://x.com/intent/follow?screen_name=${encodeURIComponent(handle)}`;
}
