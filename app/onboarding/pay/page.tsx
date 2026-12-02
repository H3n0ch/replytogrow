import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Check, Infinity as InfinityIcon, Lock, Zap } from "lucide-react";
import { PageSkeleton } from "@/components/page-shell";
import { PayPanel } from "@/components/onboarding/pay-panel";
import { OnboardingSteps, SignedInAs } from "@/components/onboarding/steps";
import { PRICING_INCLUDES, PriceCounterView } from "@/components/landing/live";
import { hasAccess, requireMember } from "@/lib/member";
import { getNichePreview } from "@/lib/network";
import { HOST_HANDLE } from "@/lib/pricing";
import { getCurrentTier, getPublicStats } from "@/lib/stats";

export const metadata = { title: "Claim your spot | Reply to Grow on X" };

export default function PayPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <Suspense fallback={<PageSkeleton />}>
        <Pay />
      </Suspense>
    </div>
  );
}

/** Who is waiting: the member's fullest niche, or the whole club while their niches are still empty. */
async function getWaiting(niches: string[]) {
  const previews = await Promise.all(niches.map(async (n) => ({ niche: n, ...(await getNichePreview(n)) })));
  const best = previews.sort((a, b) => b.count - a.count)[0];
  if (best && best.count > 0) return { count: best.count, avatars: best.avatars, niche: best.niche as string | null };
  const stats = await getPublicStats();
  return { count: stats.members, avatars: stats.avatars.slice(0, 8), niche: null };
}

async function Pay() {
  const m = await requireMember();
  if (!m.niches?.length) redirect("/onboarding/niche");
  if (hasAccess(m)) redirect("/swipe");

  if (m.status === "paused" || m.status === "banned") {
    return (
      <div className="max-w-xl rounded-2xl border border-border/60 bg-card/60 p-6 text-muted-foreground">
        Your account is {m.status}. Reach out to @{HOST_HANDLE} on X if you think this is a mistake.
      </div>
    );
  }

  const [tier, waiting] = await Promise.all([getCurrentTier(), getWaiting(m.niches)]);
  const headline =
    waiting.count === 0
      ? "Be one of the first founders in."
      : `${waiting.count} ${waiting.count === 1 ? "founder" : "founders"}${waiting.niche ? ` in ${waiting.niche}` : ""} ${waiting.count === 1 ? "is" : "are"} waiting`;

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <SignedInAs handle={m.handle} />
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Claim your spot</h1>
        </div>
        <OnboardingSteps current="pay" />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
        {/* Who they are about to meet */}
        <div className="card-soft order-2 rounded-3xl p-6 sm:p-8 lg:order-1">
          <p className="text-2xl font-semibold tracking-tight text-balance">{headline}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {waiting.count === 0
              ? "The first members shape the group. You see everyone who joins after you."
              : tier.isFree
                ? "Join to see who they are and start swiping."
                : "Pay once to see who they are and start swiping."}
          </p>
          {/* Blurred on purpose: faces are revealed after joining. */}
          <div aria-hidden className="mt-6 flex flex-wrap gap-3 select-none">
            {(waiting.avatars.length > 0 ? waiting.avatars : [null, null, null, null, null]).map((src, i) =>
              src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={src} alt="" className="size-14 rounded-full bg-muted object-cover blur-[6px]" />
              ) : (
                <span key={i} className="bg-brand size-14 rounded-full opacity-40 blur-[6px]" />
              ),
            )}
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Your niches: <span className="text-foreground">{m.niches.join(", ")}</span> ·{" "}
            <Link href="/onboarding/niche" className="underline-offset-4 hover:text-foreground hover:underline">
              Change
            </Link>
          </p>
        </div>

        {/* Payment panel */}
        <div className="order-1 rounded-3xl border border-primary/40 bg-card p-6 shadow-2xl shadow-primary/10 sm:p-8 lg:order-2">
          <div className="flex items-center justify-between gap-3">
            <p className="font-semibold">One step left</p>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{tier.label}</span>
          </div>

          <p className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-5xl font-semibold tracking-tight">${tier.price}</span>
            <span className="text-sm text-muted-foreground">{tier.isFree ? "while the group fills" : "one time"}</span>
          </p>

          <div className="mt-5">
            <PriceCounterView tier={tier} />
          </div>

          <ul className="mt-6 space-y-2.5 border-t border-border/60 pt-6 text-sm">
            {PRICING_INCLUDES.map((f) => (
              <li key={f} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <Check className="size-3" />
                </span>
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <PayPanel free={tier.isFree} label={tier.isFree ? "Claim a free spot" : `Join now, $${tier.price}`} />
          </div>

          {!tier.isFree && (
            <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <Lock className="size-3" /> Secure checkout by Dodo
              </li>
              <li className="flex items-center gap-1.5">
                <InfinityIcon className="size-3" /> One payment, no subscription
              </li>
              <li className="flex items-center gap-1.5">
                <Zap className="size-3" /> Access right after paying
              </li>
            </ul>
          )}
          <p className="mt-4 text-center text-xs text-muted-foreground">
            By {tier.isFree ? "joining" : "paying"} you agree to the{" "}
            <Link href="/terms" className="underline-offset-4 hover:text-foreground hover:underline">
              Terms
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
