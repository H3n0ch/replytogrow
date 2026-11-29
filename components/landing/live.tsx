import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getRecentMembers, getWeeklyLeaders } from "@/lib/stats";
import { HOST_HANDLE, pricing } from "@/lib/pricing";

/* Live islands for the landing page. Each one must render inside <Suspense>. */

export async function LeaderPill() {
  await connection();
  const [leader] = await getWeeklyLeaders(1);
  const handle = leader?.handle ?? HOST_HANDLE;
  return (
    <Link
      href="/leaderboard"
      className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
    >
      <LiveDot />
      <span className="font-medium text-foreground">Live</span>@{handle} leads this week
      <ArrowRight className="size-3" />
    </Link>
  );
}

export function LeaderPillFallback() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-3 py-1 text-xs text-muted-foreground">
      <LiveDot /> <span className="font-medium text-foreground">Live</span>@{HOST_HANDLE} leads this week
    </span>
  );
}

export function LiveDot() {
  return (
    <span className="relative flex size-2">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  );
}

export function CtaButton({ size = "lg" }: { size?: "lg" | "default" }) {
  return (
    <Button asChild size={size} className="bg-brand h-11 rounded-xl px-5 text-base text-white shadow-lg shadow-primary/25 hover:opacity-95">
      <a href="/api/auth/x/start">
        Join for ${pricing.lifetimePrice}
        <ArrowRight />
      </a>
    </Button>
  );
}

export function PriceNote() {
  return (
    <p className="text-sm text-muted-foreground">
      <span className="font-medium text-foreground">${pricing.lifetimePrice}</span> once. Lifetime access, no subscription.
    </p>
  );
}

/** Overlapping member photos + count. Replaces the old scrolling strip. */
export async function AvatarStack() {
  await connection();
  const members = await getRecentMembers(6);
  if (members.length < 3) return <AvatarStackFallback />;
  return (
    <Link href="/leaderboard" className="group flex items-center gap-3">
      <div className="flex -space-x-2.5">
        {members.map((m) => (
          <Avatar key={m.handle} className="size-9 border-2 border-background">
            {m.avatar_url && <AvatarImage src={m.avatar_url} alt="" />}
            <AvatarFallback>{m.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
        ))}
      </div>
      <span className="text-sm text-muted-foreground group-hover:text-foreground">Founders are already here</span>
    </Link>
  );
}

export function AvatarStackFallback() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex -space-x-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="size-9 rounded-full border-2 border-background bg-secondary" />
        ))}
      </div>
      <span className="text-sm text-muted-foreground">Be one of the first founders</span>
    </div>
  );
}

export async function LeaderboardPreview() {
  await connection();
  const leaders = await getWeeklyLeaders(5);
  if (leaders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
        The week just started. The first approved reply puts you on top.
      </div>
    );
  }
  return (
    <ol className="space-y-2">
      {leaders.map((l, i) => (
        <li
          key={l.handle}
          className={`flex items-center gap-3 rounded-xl border p-3 ${i < 3 ? "border-primary/40 bg-primary/5" : "border-border/60 bg-card/60"}`}
        >
          <span className={`w-6 text-center font-mono text-sm ${i < 3 ? "text-primary" : "text-muted-foreground"}`}>{i + 1}</span>
          <Avatar className="size-8">
            {l.avatar_url && <AvatarImage src={l.avatar_url} alt="" />}
            <AvatarFallback>{l.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="flex-1 truncate text-sm">@{l.handle}</span>
          <span className="font-mono text-sm">{l.points} pts</span>
        </li>
      ))}
    </ol>
  );
}

export function LeaderboardPreviewFallback() {
  return <div className="h-40 animate-pulse rounded-xl bg-muted/40" />;
}
