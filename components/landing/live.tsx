import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCurrentTier, getRecentMembers, getWeeklyLeaders } from "@/lib/stats";
import { FULL_PRICE, HOST_HANDLE, type Tier } from "@/lib/pricing";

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

export async function PrimaryCta({ size = "lg" }: { size?: "lg" | "default" }) {
  await connection();
  const tier = await getCurrentTier();
  return <CtaButton founder={tier.isFounder} size={size} />;
}

/** No price on the button; the price lives in the pricing section. */
export function CtaButton({ founder = false, size = "lg" }: { founder?: boolean; size?: "lg" | "default" }) {
  return (
    <Button asChild size={size} className="bg-brand h-11 rounded-xl px-5 text-base text-white shadow-lg shadow-primary/25 hover:opacity-95">
      <a href="/api/auth/x/start">
        {founder ? "Claim a founder spot" : "Join the club"}
        <ArrowRight />
      </a>
    </Button>
  );
}

export const PRICING_INCLUDES = [
  "Swipe and match with founders in your niche",
  "Members reply to your posts on X",
  "Weekly leaderboard for extra reach",
  "One payment, no subscription",
];

const JOIN_STEPS = ["Sign in with X", "Set up your card", "Pay once, you're in"];

export async function PricingCard() {
  await connection();
  return <PricingCardView tier={await getCurrentTier()} />;
}

export function PricingCardView({ tier }: { tier: Tier }) {
  const discounted = tier.price < FULL_PRICE;
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-primary/40 bg-card p-8 shadow-2xl shadow-primary/10">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">Lifetime access</p>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{tier.label}</span>
      </div>
      <p className="mt-6 flex items-baseline gap-3">
        {discounted && <span className="text-2xl text-muted-foreground line-through">${FULL_PRICE}</span>}
        <span className="text-5xl font-semibold tracking-tight">${tier.price}</span>
        <span className="text-sm text-muted-foreground">one time</span>
      </p>
      <div className="mt-5">
        <PriceCounterView tier={tier} />
      </div>
      <ul className="mt-6 space-y-2.5 text-sm">
        {PRICING_INCLUDES.map((f) => (
          <li key={f} className="flex items-start gap-2.5">
            <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <Check className="size-3" />
            </span>
            {f}
          </li>
        ))}
      </ul>
      <div className="mt-8 [&_a]:w-full">
        <CtaButton founder={tier.isFounder} />
      </div>
      <ol className="mt-6 grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
        {JOIN_STEPS.map((s, i) => (
          <li key={s}>
            <span className="mx-auto mb-1 grid size-6 place-items-center rounded-full bg-muted font-mono text-foreground">
              {i + 1}
            </span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

export function PricingCardFallback() {
  return <div className="mx-auto h-[34rem] w-full max-w-md animate-pulse rounded-3xl bg-muted/40" />;
}

export async function PriceCounter() {
  await connection();
  return <PriceCounterView tier={await getCurrentTier()} />;
}

/** "13 of 50 spots left at $19 · then $29" with a progress bar; plain price on the last tier. */
export function PriceCounterView({ tier }: { tier: Tier }) {
  if (tier.left === null || tier.size === null) {
    return (
      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">${tier.price}</span> once. Lifetime access, no subscription.
      </p>
    );
  }
  const pct = Math.round(((tier.size - tier.left) / tier.size) * 100);
  return (
    <div className="w-full max-w-xs space-y-2">
      <p className="text-sm">
        <span className="font-semibold text-primary">
          {tier.left} of {tier.size}
        </span>{" "}
        <span className="text-muted-foreground">
          spots left at ${tier.price}
          {tier.nextPrice && ` · then $${tier.nextPrice}`}
        </span>
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(pct, 3)}%` }} />
      </div>
    </div>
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
