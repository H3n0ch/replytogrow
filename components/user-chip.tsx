import Link from "next/link";
import type { ReactNode } from "react";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { hasDatabase } from "@/lib/env";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getUnseenReplyCount } from "@/lib/inbox";
import { countCircleToReply, countUnseenMatches, getWaitingLikerIds } from "@/lib/matches";

/** Reads the session cookie, so it must render inside <Suspense>. */
export async function UserChip({ fallback }: { fallback: ReactNode }) {
  let session = null;
  try {
    session = await getSession();
  } catch {
    // SESSION_SECRET not configured yet
  }
  if (!session) return fallback;

  let avatar: string | null = null;
  let isHost = false;
  let unseen = 0;
  let newMatches = 0;
  let waiting = 0;
  let circlePosts = 0;
  if (hasDatabase()) {
    const { data } = await db()
      .from("members")
      .select("avatar_url, is_host, status, replies_seen_at")
      .eq("id", session.memberId)
      .maybeSingle();
    avatar = data?.avatar_url ?? null;
    isHost = Boolean(data?.is_host);
    const [replies, matches, likers, circle] = await Promise.all([
      data?.status === "active" ? getUnseenReplyCount(session.memberId, data.replies_seen_at) : 0,
      data ? countUnseenMatches(session.memberId) : 0,
      data ? getWaitingLikerIds(session.memberId) : new Set<string>(),
      data ? countCircleToReply(session.memberId) : 0,
    ]);
    unseen = replies;
    newMatches = matches;
    waiting = likers.size;
    circlePosts = circle;
  }

  return (
    <>
      {isHost && (
        <Link href="/admin" className="rounded-full px-3 py-1 text-sm text-muted-foreground hover:text-foreground">
          Admin
        </Link>
      )}
      {/* New posts in my circle that I haven't replied to yet. */}
      {circlePosts > 0 && (
        <Link
          href="/matches"
          className="relative flex items-center rounded-full border border-primary/30 bg-card px-4 py-1.5 text-sm font-medium text-primary shadow-sm hover:bg-primary/5"
        >
          Circle
          <span
            aria-label={`${circlePosts} new posts in your circle`}
            className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] leading-none font-semibold text-white ring-2 ring-background animate-in zoom-in-50"
          >
            {circlePosts > 9 ? "9+" : circlePosts}
          </span>
        </Link>
      )}
      {/* Badge: people who liked me and wait for my answer. They come first in Discover. */}
      <Link
        href={waiting === 0 && newMatches > 0 ? "/matches" : "/discover"}
        className="bg-brand relative flex items-center rounded-full px-4 py-1.5 text-sm font-medium text-white shadow-md shadow-primary/25 hover:opacity-95"
      >
        Swipe
        {waiting + newMatches > 0 && (
          <span
            aria-label={`${waiting} waiting for you, ${newMatches} new matches`}
            className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] leading-none font-semibold text-white ring-2 ring-background animate-in zoom-in-50"
          >
            {waiting + newMatches > 9 ? "9+" : waiting + newMatches}
          </span>
        )}
      </Link>
      {unseen > 0 && (
        <Link
          href="/my-posts#replies"
          className="flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-sm font-medium text-primary-foreground"
        >
          Replies <span className="grid size-5 place-items-center rounded-full bg-primary-foreground text-xs text-primary">{unseen > 9 ? "9+" : unseen}</span>
        </Link>
      )}
      <Link
      href="/settings"
      className="flex items-center gap-2 rounded-full border border-border/60 py-1 pl-1 pr-3 text-sm hover:bg-muted/50"
    >
      <Avatar className="size-6">
        {avatar && <AvatarImage src={avatar} alt="" />}
        <AvatarFallback>{session.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      @{session.handle}
    </Link>
    </>
  );
}
