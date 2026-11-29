import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Infinity as InfinityIcon, Loader2, Lock, Zap } from "lucide-react";
import { PayButton } from "@/components/onboarding/pay-button";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/page-shell";
import { CardForm } from "@/components/onboarding/card-form";
import { requireMember } from "@/lib/member";
import { FULL_PRICE, HOST_HANDLE } from "@/lib/pricing";
import { getCurrentTier } from "@/lib/stats";
import { PRICING_INCLUDES, PriceCounterView } from "@/components/landing/live";
import type { Member } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { shareCardUrl } from "@/lib/share";
import { MemberCard, type MemberCardData } from "@/components/member-card";

export default function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <Suspense fallback={<PageSkeleton />}>
        <Onboarding searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Step = "card" | "live" | "seat";

async function Onboarding({ searchParams }: { searchParams: PageProps<"/onboarding">["searchParams"] }) {
  const [m, sp] = await Promise.all([requireMember(), searchParams]);
  const editing = sp.step === "card";
  const step: Step =
    editing || !m.onboarded_at
      ? "card"
      : sp.step === "live"
        ? "live"
        : "seat";

  // Done with onboarding: active members go straight to the swipe deck. Everyone else
  // (not paid yet, paused or banned) stays on the seat step.
  if (step === "seat" && !sp.paid && !sp.pay && m.status === "active") redirect("/discover");

  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-sm text-muted-foreground">
            Signed in as @{m.handle} ·{" "}
            <form action="/api/auth/logout" method="post" className="inline">
              <button className="underline-offset-4 hover:text-foreground hover:underline">Not you? Sign out</button>
            </form>
          </div>
          {step !== "live" && (
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">
              {{ card: "Set up your card", seat: m.status === "active" ? "Your seat" : "Claim your seat" }[step]}
            </h1>
          )}
          {step === "card" && (
            <p className="mt-1 text-muted-foreground">
              This is what members see next to your posts. Only two things are required. The rest helps people pick you.
            </p>
          )}
        </div>
        {!editing && <Steps current={step} />}
      </div>

      {step === "card" && (
        <CardForm
          handle={m.handle}
          avatarUrl={m.avatar_url}
          followers={m.followers_count}
          isEdit={Boolean(m.onboarded_at)}
          initial={{
            email: m.email ?? "",
            niches: m.niches ?? [],
            displayName: m.display_name ?? m.name ?? "",
            oneLiner: m.one_liner ?? "",
            website: m.website?.replace(/^https?:\/\//, "") ?? "",
            stage: m.stage,
            bio: m.bio ?? "",
            lookingFor: m.looking_for ?? [],
          }}
        />
      )}
      {step === "live" && <LiveStep m={m} />}
      {sp.pay && (
        <p className="mb-6 max-w-xl rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-sm text-destructive">
          {sp.pay === "unavailable" ? "Checkout is not set up yet. Please try again later." : "Checkout failed. Please try again."}
        </p>
      )}
      {step === "seat" && <SeatStep m={m} justPaid={sp.paid === "1"} />}
    </>
  );
}

function Steps({ current }: { current: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: "card", label: "Card" },
    { id: "live", label: "Share" },
    { id: "seat", label: "Seat" },
  ];
  const idx = steps.findIndex((s) => s.id === current);
  return (
    <ol className="flex items-center gap-2 text-sm">
      {steps.map((s, i) => (
        <li key={s.id} className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full border text-xs",
              i < idx && "border-primary bg-primary text-primary-foreground",
              i === idx && "bg-brand border-transparent text-white shadow-md shadow-primary/25",
              i > idx && "border-border text-muted-foreground",
            )}
          >
            {i < idx ? <Check className="size-3.5" /> : i + 1}
          </span>
          <span className={i === idx ? "text-foreground" : "text-muted-foreground"}>{s.label}</span>
          {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-border" />}
        </li>
      ))}
    </ol>
  );
}

function LiveStep({ m }: { m: Member }) {
  const handle = m.handle;
  const card = toCardData(m);

  return (
    <div className="relative isolate mx-auto flex max-w-md flex-col items-center pb-8 text-center">
      <div className="bg-glow pointer-events-none absolute -inset-x-40 -top-24 bottom-1/3 -z-10" />

      <div className="w-full">
        <MemberCard m={card} spotlight />
      </div>

      <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <Button
          asChild
          size="lg"
          className="bg-brand h-12 rounded-xl px-6 text-base text-white shadow-lg shadow-primary/25 hover:opacity-95"
        >
          <a href={shareCardUrl(handle)} target="_blank" rel="noreferrer">
            Share my card on X
          </a>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-12 rounded-xl bg-card px-6 text-base">
          <Link href="/onboarding">
            Continue <ArrowRight />
          </Link>
        </Button>
      </div>

      <p className="mt-5 text-sm text-muted-foreground">
        <Link href={`/u/${handle}`} className="underline-offset-4 hover:text-foreground hover:underline">
          View public card
        </Link>{" "}
        ·{" "}
        <Link href="/onboarding?step=card" className="underline-offset-4 hover:text-foreground hover:underline">
          Edit card
        </Link>
      </p>
    </div>
  );
}

async function SeatStep({ m, justPaid }: { m: Member; justPaid: boolean }) {
  // Back from Dodo, but the webhook hasn't activated the member yet (usually a few seconds).
  if (justPaid && m.status === "pending") {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-3xl border border-primary/40 bg-card p-8 text-center shadow-2xl shadow-primary/10">
        <Loader2 className="mx-auto size-8 animate-spin text-primary" />
        <p className="text-lg font-medium">Payment received</p>
        <p className="text-muted-foreground">Unlocking your seat. This takes a few seconds.</p>
        <Button asChild variant="outline" className="h-11 w-full rounded-xl">
          <Link href="/onboarding?paid=1">Check again</Link>
        </Button>
      </div>
    );
  }
  if (m.status === "active") {
    return (
      <div className="max-w-xl space-y-4 rounded-2xl border border-primary/40 bg-primary/5 p-6">
        <p className="text-lg font-medium">You are in.</p>
        <p className="text-muted-foreground">Find founders and match with them.</p>
        <Button asChild size="lg" className="h-11 px-5">
          <Link href="/discover">
            Start swiping <ArrowRight />
          </Link>
        </Button>
      </div>
    );
  }
  if (m.status === "paused" || m.status === "banned") {
    return (
      <div className="max-w-xl rounded-2xl border border-border/60 bg-card/60 p-6 text-muted-foreground">
        Your account is {m.status}. Reach out to @{HOST_HANDLE} on X if you think this is a mistake.
      </div>
    );
  }

  const tier = await getCurrentTier();
  const discounted = tier.price < FULL_PRICE;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
      {/* Their card: what they're about to unlock */}
      <div className="order-2 lg:order-1">
        <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
          <span className="grid size-5 place-items-center rounded-full bg-primary/10 text-primary">
            <Check className="size-3" />
          </span>
          Your card is ready. Members see it as soon as you join.
        </p>
        <MemberCard m={toCardData(m)} />
        <Link
          href="/onboarding?step=card"
          className="mt-3 inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Edit card
        </Link>
      </div>

      {/* Payment panel */}
      <div className="order-1 rounded-3xl border border-primary/40 bg-card p-6 shadow-2xl shadow-primary/10 sm:p-8 lg:order-2">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">One step left</p>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">{tier.label}</span>
        </div>

        <p className="mt-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          {discounted && <span className="text-2xl text-muted-foreground line-through">${FULL_PRICE}</span>}
          <span className="text-5xl font-semibold tracking-tight">${tier.price}</span>
          <span className="text-sm text-muted-foreground">once · lifetime access</span>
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

        <form action="/api/checkout" method="post" className="mt-8">
          <PayButton label={tier.isFounder ? "Claim my founder spot" : "Join the club"} />
        </form>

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
      </div>
    </div>
  );
}

function toCardData(m: Member): MemberCardData {
  return {
    handle: m.handle,
    avatarUrl: m.avatar_url,
    displayName: m.display_name ?? m.name,
    oneLiner: m.one_liner,
    website: m.website,
    stage: m.stage,
    bio: m.bio,
    niches: m.niches ?? [],
    lookingFor: m.looking_for ?? [],
    followers: m.followers_count,
  };
}
