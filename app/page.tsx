import Link from "next/link";
import { Suspense } from "react";
import {
  Check,
  Compass,
  HeartHandshake,
  MessageSquareReply,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AvatarStack,
  AvatarStackFallback,
  CtaButton,
  LeaderPill,
  LeaderPillFallback,
  LeaderboardPreview,
  LeaderboardPreviewFallback,
  PriceCounter,
  PricingCard,
  PricingCardFallback,
  PrimaryCta,
} from "@/components/landing/live";
import { LoginError } from "@/components/landing/login-error";
import { HeroPreview } from "@/components/landing/hero-preview";
import { HOST_HANDLE, priceLadderText } from "@/lib/pricing";

const FEATURES = [
  {
    icon: Search,
    title: "Find your people",
    text: "Founders in your niche, early on, active right now. On X they exist, but you never see them. Here they're all in one place.",
  },
  {
    icon: MessageSquareReply,
    title: "Get answered",
    text: "On X a reply to a stranger usually goes nowhere. Here everyone signed up to help each other, so your replies get replies back.",
  },
  {
    icon: HeartHandshake,
    title: "Don't grow alone",
    text: "Growing from zero is lonely and most people quit after two weeks. A group on the same path keeps you going.",
  },
  {
    icon: Compass,
    title: "Built by one of you",
    text: `@${HOST_HANDLE} started this club to grow from zero too, and shares what works along the way.`,
  },
];

const STEPS = [
  {
    title: "Like founders",
    text: "Swipe through founders in your niche. Like the ones you want to grow with.",
  },
  {
    title: "Match",
    text: "When they like you back, it's a match. Only mutual, never one-sided.",
  },
  {
    title: "Reply and earn",
    text: "Reply to each other's posts on X, paste the link, and earn points for every verified reply.",
  },
];

const SAFETY = [
  "You sign in with X. We never see your password.",
  "Read only access. We cannot post, like, follow or DM.",
  "Nothing is automated. You post every reply yourself.",
  "Only real replies count. Generic praise gets rejected.",
  "No bots, no follow trains, no engagement farms.",
];

const FAQ = [
  {
    q: "How much does it cost?",
    a: `One payment, lifetime access, no subscription. The price goes up as the club grows: ${priceLadderText()}`,
  },
  {
    q: "How do I join?",
    a: "Sign in with X, set up your card, then pay once. You're in right after the payment. We ask you to sign in first so your payment is linked to your X account.",
  },
  {
    q: "What counts as a reply?",
    a: "A reply from your own account to a post by another member, within 48 hours. It has to say something specific. 'Great post' does not count. Not sure what to say? Ask an AI for help. It keeps the conversation moving, and the others do the same for you.",
  },
  {
    q: "Is there a limit?",
    a: "No. Every real reply earns points. The more you engage, the more X shows your posts, so reply as much as you like.",
  },
  {
    q: "What data do you read?",
    a: "Your public X profile (name, handle, avatar, follower count) and the public posts you paste. Nothing private, no DMs.",
  },
  {
    q: "Can my X account get in trouble?",
    a: "You post every reply yourself, like any normal user, and the app has read only access, so it never acts on your account. Keep your replies real and you're doing what X wants: actual conversations. And let's face it: at 0 to a few hundred followers, the bigger risk is staying invisible.",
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
            <Suspense fallback={<LeaderPillFallback />}>
              <LeaderPill />
            </Suspense>
            <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
              Starting on X with{" "}
              <span className="relative inline-block whitespace-nowrap text-primary">
                0 followers?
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
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground">
              Don&apos;t ask 1,000 strangers to follow you. Join founders who
              start at zero too: match, follow each other, and reply to each
              other&apos;s posts.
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
            <div className="mt-10 flex flex-col items-center gap-6 sm:flex-row lg:items-center">
              <Suspense fallback={<AvatarStackFallback />}>
                <AvatarStack />
              </Suspense>
              <Suspense fallback={null}>
                <PriceCounter />
              </Suspense>
            </div>
          </div>
          <HeroPreview />
        </div>
      </section>

      {/* Why join */}
      <section className="mx-auto max-w-6xl px-4 pb-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            A running club for X.
          </h2>
          <p className="mt-4 text-pretty text-muted-foreground">
            Anyone can run outside for free. People join a club for the group,
            the motivation and the routine. Same here: everything below happens
            on X, you just stop doing it alone.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card-soft rounded-2xl p-6">
              <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <p className="mt-4 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 01 How it works */}
      <section id="how" className="bg-muted/60">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <Eyebrow n="01" label="How it works" />
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Three steps. Every day.
          </h2>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="card-soft rounded-2xl p-6">
                <span className="bg-brand grid size-9 place-items-center rounded-full font-mono text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <p className="mt-4 text-lg font-semibold">{s.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 02 Leaderboard */}
      <section className="border-t border-border/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-24 md:grid-cols-2">
          <div>
            <Eyebrow n="02" label="Leaderboard" />
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              The most helpful founders win.
            </h2>
            <p className="mt-4 text-muted-foreground">
              Points reset every Monday. The top repliers of the week get the
              most reach, so showing up beats having a big account.
            </p>
            <Button asChild variant="outline" className="mt-6">
              <Link href="/leaderboard">Full leaderboard</Link>
            </Button>
          </div>
          <Suspense fallback={<LeaderboardPreviewFallback />}>
            <LeaderboardPreview />
          </Suspense>
        </div>
      </section>

      {/* 03 Safety */}
      <section className="bg-muted/60">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <Eyebrow n="03" label="Safety" />
          <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
            Not a follow train.
          </h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {SAFETY.map((s) => (
              <li
                key={s}
                className="card-soft flex items-start gap-3 rounded-xl p-4 text-foreground/80"
              >
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                  <Check className="size-3.5" />
                </span>
                {s}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-muted-foreground">
            Read the{" "}
            <Link
              href="/terms"
              className="text-foreground underline-offset-4 hover:underline"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="text-foreground underline-offset-4 hover:underline"
            >
              Privacy
            </Link>
            .
          </p>
        </div>
      </section>

      {/* 04 Pricing */}
      <section id="pricing" className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-4 py-24">
          <div className="mx-auto max-w-2xl text-center">
            <div className="flex justify-center">
              <Eyebrow n="04" label="Pricing" />
            </div>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Pay once. Stay for good.
            </h2>
            <p className="mt-4 text-pretty text-muted-foreground">
              The first members get in at the founder price. It goes up as the club grows.
            </p>
          </div>
          <div className="mt-10">
            <Suspense fallback={<PricingCardFallback />}>
              <PricingCard />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Founder note */}
      <section className="border-t border-border/60">
        <figure className="mx-auto max-w-3xl px-4 py-24">
          <blockquote className="text-xl leading-relaxed text-pretty sm:text-2xl">
            &ldquo;Posting into the void is the worst part of building in
            public. I built this so founders who actually care can find each
            other, reply for real, and grow together.&rdquo;
          </blockquote>
          <figcaption className="mt-6 flex items-center gap-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`https://unavatar.io/x/${HOST_HANDLE}`}
              alt=""
              className="size-10 rounded-full bg-muted"
            />
            <div>
              <p className="font-medium">Founder, Reply to Grow</p>
              <a
                href={`https://x.com/${HOST_HANDLE}`}
                target="_blank"
                rel="noreferrer"
                className="text-muted-foreground hover:text-foreground"
              >
                @{HOST_HANDLE}
              </a>
            </div>
          </figcaption>
        </figure>
      </section>

      {/* 05 FAQ */}
      <section id="faq" className="bg-muted/60">
        <div className="mx-auto max-w-3xl px-4 py-24">
          <Eyebrow n="05" label="Questions" />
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
            Your next real reply is one link away.
          </h2>
          <p className="mt-4 text-white/80">
            Join the founders who reply to each other every day.
          </p>
          <div className="mt-8 [&_a]:bg-none [&_a]:bg-white [&_a]:text-primary [&_a]:shadow-black/10">
            <Suspense fallback={<CtaButton />}>
              <PrimaryCta />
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
