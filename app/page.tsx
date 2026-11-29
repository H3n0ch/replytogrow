import Link from "next/link";
import { Suspense } from "react";
import { Check, Quote, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  CtaButton,
  PricingCard,
  PricingCardFallback,
  PrimaryCta,
  ProofBar,
  ProofBarFallback,
} from "@/components/landing/live";
import { Features, FeaturesFallback, Steps, StepsFallback } from "@/components/landing/features";
import { LoginError } from "@/components/landing/login-error";
import { HOST_HANDLE, PRICE_TIERS, priceLadderText } from "@/lib/pricing";

const FREE_SPOTS = PRICE_TIERS[0].upTo;
const PRICE_AFTER = PRICE_TIERS[1].price;

const SAFETY = [
  "You sign in with X. We never see your password.",
  "Read only access. We cannot post, like, follow or DM.",
  "Nothing is automated. You post everything yourself.",
  "Give back because you want to. Nobody can demand likes, replies or follows, and members who do are removed.",
  "No bots, no follow trains, no engagement farms.",
];

const PAINS = [
  {
    said: "I post every day and get 0 replies.",
    answer: "Your posts aren't bad. They just never get a fair shot.",
  },
  {
    said: "Nobody knows I exist.",
    answer: "Founders at your stage will know you, and you'll know them.",
  },
  {
    said: "Building alone sucks.",
    answer: "A support group that grows with you.",
  },
];

const FAQ = [
  {
    q: "Why do my posts get no replies?",
    a: "X shows a new post to a small group first and spreads it only if people react early. At 0 followers that group is tiny, so good posts go nowhere. Here, founders in your niche see your post while it's fresh.",
  },
  {
    q: "How is this different from an engagement pod?",
    a: "Nobody is asked to like or reply. You match with founders in your niche, and one shared feed makes sure you actually see each other's posts. Following alone doesn't do that on an algorithmic feed.",
  },
  {
    q: "How much does it cost?",
    a: `${priceLadderText()} No subscription.`,
  },
  {
    q: "Why does it cost money later?",
    a: "The group and the support are the value. The first members build that, so they join free.",
  },
  {
    q: "How do I join?",
    a: "Sign in with X, pick your niche, start swiping.",
  },
  {
    q: "Do members have to reply to my posts?",
    a: "No. Every post you share lands in front of your network. What they do with it is up to them.",
  },
  {
    q: "Do you guarantee replies or followers?",
    a: "No, and nobody honestly can. What we do deliver: you find founders in your niche, and they see the posts you share. At 0 followers on X, that is often nobody.",
  },
  {
    q: "What if there's nobody in my niche yet?",
    a: "You see the whole community until your niche fills up.",
  },
  {
    q: "What data do you read?",
    a: "Your public X profile (name, handle, avatar, bio). We can't post, like, follow or DM.",
  },
  {
    q: "Can my X account get in trouble?",
    a: "We never touch your account and never ask you to trade engagement. You use X like you normally do.",
  },
];

function Eyebrow({ n, label }: { n: string; label: string }) {
  return (
    <p className="font-mono text-xs uppercase tracking-widest text-primary">
      {n} <span className="text-muted-foreground">/ {label}</span>
    </p>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="bg-glow absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-6xl items-center gap-16 px-4 pt-14 pb-20 sm:pt-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Real founders who{" "}
              <span className="relative inline-block whitespace-nowrap text-primary">
                show up
                <svg
                  aria-hidden
                  viewBox="0 0 300 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-highlight"
                >
                  <path
                    d="M2 9c60-6 140-8 296-3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>{" "}
              for your posts.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground">
              X tests every post on a small group first. At 0 followers nobody
              replies, and it dies. Here, every post you share lands in front
              of founders in your niche.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
              <Suspense fallback={<CtaButton />}>
                <PrimaryCta />
              </Suspense>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-xl bg-card px-5 text-base"
              >
                <Link href="#how">How it works</Link>
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Sign in with X. Read only. Nothing automated.
            </p>
            <Suspense fallback={null}>
              <LoginError />
            </Suspense>
            {/* Live proof bar */}
            <div className="mt-10">
              <Suspense fallback={<ProofBarFallback />}>
                <ProofBar />
              </Suspense>
            </div>
          </div>
          <div className="bg-brand mx-auto w-full max-w-xl rounded-3xl p-px shadow-2xl shadow-primary/20">
            <video
              src="/reply-to-grow-explainer.mp4"
              className="block h-auto w-full rounded-[calc(1.5rem-1px)] bg-card"
              autoPlay
              muted
              loop
              playsInline
              controls
              preload="metadata"
            />
          </div>
        </div>
      </section>

      {/* Club */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
            A support group to get started.
          </h2>
          <p className="mt-4 text-lg text-pretty text-muted-foreground">
            On X, nobody finds you yet. Here, founders at your stage see your
            posts.{" "}
            <span className="font-medium text-foreground">
              Give back what you get: show up for theirs too.
            </span>
          </p>
        </div>
        <Suspense fallback={<FeaturesFallback />}>
          <Features />
        </Suspense>

        {/* Why care: what founders say, and the answer */}
        <ul className="mt-5 grid gap-5 md:grid-cols-3">
          {PAINS.map(({ said, answer }) => (
            <li key={said} className="rounded-3xl border border-border/60 bg-card/60 p-6">
              <p className="text-muted-foreground">&ldquo;{said}&rdquo;</p>
              <p className="mt-3 font-medium text-pretty">{answer}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* 01 How it works */}
      <section id="how" className="bg-muted/60">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <div className="text-center">
            <div className="flex justify-center">
              <Eyebrow n="01" label="Three steps" />
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              How it works
            </h2>
          </div>
          <Suspense fallback={<StepsFallback />}>
            <Steps />
          </Suspense>
        </div>
      </section>

      {/* Founder story */}
      <section className="relative overflow-hidden border-t border-border/60">
        <div className="bg-glow absolute inset-0 -z-10 opacity-70" />
        <div className="mx-auto max-w-3xl px-4 py-24">
          {/* Gradient hairline around the card */}
          <div className="bg-brand rounded-3xl p-px shadow-2xl shadow-primary/15">
            <figure className="relative rounded-[calc(1.5rem-1px)] bg-card px-6 py-10 sm:px-12 sm:py-12">
              <Quote aria-hidden className="size-10 fill-primary/15 text-primary/40" />
              <blockquote className="mt-4 text-xl leading-relaxed font-medium text-pretty sm:text-2xl">
                &ldquo;I started @{HOST_HANDLE} at 0 followers. Posting into the
                void is the worst part of building in public.{" "}
                <span className="text-primary">So I built the group I needed.</span>&rdquo;
              </blockquote>
              <figcaption className="mt-8 flex items-center gap-3 border-t border-border/60 pt-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`https://unavatar.io/x/${HOST_HANDLE}`}
                  alt=""
                  className="size-12 rounded-full bg-muted ring-2 ring-primary/40"
                />
                <a
                  href={`https://x.com/${HOST_HANDLE}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium hover:text-primary"
                >
                  @{HOST_HANDLE}
                </a>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* 02 Safety */}
      <section className="bg-muted/60">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
          <div className="lg:sticky lg:top-24">
            <span className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
              <ShieldCheck className="size-7" />
            </span>
            <div className="mt-6">
              <Eyebrow n="02" label="Safety" />
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
              Not a follow train.
            </h2>
            <p className="mt-6 text-sm text-muted-foreground">
              Read the{" "}
              <Link
                href="/terms"
                className="text-foreground underline underline-offset-4 hover:text-primary"
              >
                Terms
              </Link>{" "}
              and{" "}
              <Link
                href="/privacy"
                className="text-foreground underline underline-offset-4 hover:text-primary"
              >
                Privacy
              </Link>
              .
            </p>
          </div>
          <ul className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-black/20">
            {SAFETY.map((s) => (
              <li key={s} className="flex items-start gap-4 p-5 sm:px-7">
                <span className="bg-brand mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-white">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
                <span className="text-foreground/90">{s}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 03 Pricing */}
      <section id="pricing" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <div className="flex justify-center">
              <Eyebrow n="03" label="Pricing" />
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Free while the group fills.
            </h2>
            <p className="mt-4 text-pretty text-muted-foreground">
              $0 for the first {FREE_SPOTS} founders. After that it&apos;s ${PRICE_AFTER} once,
              because the group and the support are the value.
            </p>
          </div>
          <div className="mt-10">
            <Suspense fallback={<PricingCardFallback />}>
              <PricingCard />
            </Suspense>
          </div>
        </div>
      </section>

      {/* 04 FAQ */}
      <section id="faq" className="bg-muted/60">
        <div className="mx-auto max-w-3xl px-4 py-24">
          <Eyebrow n="04" label="Questions" />
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Questions, answered.
          </h2>
          <Accordion type="single" collapsible className="mt-8">
            {FAQ.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-base">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="px-4 py-24">
        <div className="bg-brand mx-auto flex max-w-4xl flex-col items-center rounded-3xl px-6 py-16 text-center text-white shadow-2xl shadow-primary/25">
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Stop posting into the void.
          </h2>
          <div className="mt-8 [&_a]:bg-none [&_a]:bg-white [&_a]:text-primary [&_a]:shadow-black/10">
            <Suspense fallback={<CtaButton />}>
              <PrimaryCta showPrice={false} />
            </Suspense>
          </div>
          <p className="mt-3 text-xs text-white/70">
            Sign in with X. Read only. Nothing automated.
          </p>
        </div>
      </section>
    </>
  );
}
