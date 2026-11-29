import { connection } from "next/server";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getCurrentTier, getPublicStats } from "@/lib/stats";
import { type Tier } from "@/lib/pricing";

/* Live islands for the landing page. Each one must render inside <Suspense>. */

export function LiveDot() {
  return (
    <span className="relative flex size-2">
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  );
}

/** "Claim a free spot" in the hero, "Join now, $49" once the free spots are gone. `showPrice={false}` for the closing call to action. */
export async function PrimaryCta({ showPrice = true }: { showPrice?: boolean }) {
  await connection();
  const tier = await getCurrentTier();
  return <CtaButton free={tier.isFree} price={showPrice ? tier.price : undefined} />;
}

export function CtaButton({ free = true, price }: { free?: boolean; price?: number }) {
  return (
    <Button asChild size="lg" className="bg-brand h-11 rounded-xl px-5 text-base text-white shadow-lg shadow-primary/25 hover:opacity-95">
      <a href="/api/auth/x/start">
        {free ? "Claim a free spot" : "Join now"}
        {!free && price !== undefined && `, $${price}`}
        <ArrowRight />
      </a>
    </Button>
  );
}

/** "12 founders · 4 joined this week · 38 free spots left" and a row of member photos. */
export async function ProofBar() {
  await connection();
  const s = await getPublicStats();
  return (
    <div className="flex flex-col items-center gap-3 lg:items-start">
      <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-border/60 bg-card/60 px-4 py-1.5 text-sm text-muted-foreground">
        <LiveDot />
        <span>
          <span className="font-medium text-foreground">{s.members}</span> {s.members === 1 ? "founder" : "founders"}
        </span>
        <span aria-hidden>·</span>
        <span>
          <span className="font-medium text-foreground">{s.this_week}</span> joined this week
        </span>
        {s.spots_left > 0 && (
          <>
            <span aria-hidden>·</span>
            <span>
              <span className="font-medium text-foreground">{s.spots_left}</span> free{" "}
              {s.spots_left === 1 ? "spot" : "spots"} left
            </span>
          </>
        )}
      </p>
      {s.avatars.length > 0 && (
        <div className="flex -space-x-2.5">
          {s.avatars.map((src, i) => (
            <Avatar key={i} className="size-9 border-2 border-background">
              <AvatarImage src={src} alt="" />
              <AvatarFallback />
            </Avatar>
          ))}
        </div>
      )}
    </div>
  );
}

export function ProofBarFallback() {
  return <div className="h-9 w-80 max-w-full animate-pulse rounded-full bg-muted/40" />;
}

export const PRICING_INCLUDES = [
  "Swipe and match with founders in your niche",
  "Share your posts with your network",
  "One feed with your network's posts",
  "Lifetime access, no subscription",
];

export async function PricingCard() {
  await connection();
  return <PricingCardView tier={await getCurrentTier()} />;
}

export function PricingCardView({ tier }: { tier: Tier }) {
  const joinSteps = ["Sign in with X", "Pick your niche", tier.isFree ? "Start swiping" : "Pay once, start swiping"];
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-primary/40 bg-card p-8 shadow-2xl shadow-primary/10">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">Lifetime access</p>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{tier.label}</span>
      </div>
      <p className="mt-6 flex items-baseline gap-3">
        <span className="text-5xl font-semibold tracking-tight">${tier.price}</span>
        <span className="text-sm text-muted-foreground">{tier.isFree ? "while the group fills" : "one time"}</span>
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
        <CtaButton free={tier.isFree} price={tier.price} />
      </div>
      <ol className="mt-6 grid grid-cols-3 gap-2 text-center text-xs text-muted-foreground">
        {joinSteps.map((s, i) => (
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

/** "13 of 56 free spots left · then $49" with a progress bar; plain price once the free spots are gone. */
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
          {tier.isFree ? "free spots left" : `spots left at $${tier.price}`}
          {tier.nextPrice && ` · then $${tier.nextPrice}`}
        </span>
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(pct, 3)}%` }} />
      </div>
    </div>
  );
}
