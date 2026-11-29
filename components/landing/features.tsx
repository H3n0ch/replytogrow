import { connection } from "next/server";
import { type ReactNode } from "react";
import { ArrowRight, Handshake, Link2, Send, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getPublicStats } from "@/lib/stats";
import { HOST_HANDLE } from "@/lib/pricing";

/* The three feature cards under "A support group to get started." and the three "How it works" steps,
   each with a small wordless product sketch. The faces in the sketches are real member photos;
   a gradient shows only while loading or when a photo is missing. */

const GRADIENTS = [
  "from-sky-400 to-blue-600",
  "from-emerald-400 to-teal-600",
  "from-violet-400 to-indigo-600",
  "from-amber-400 to-orange-600",
  "from-rose-400 to-pink-600",
  "from-cyan-400 to-sky-600",
  "from-fuchsia-400 to-purple-600",
];

/** The most faces one section shows (the steps: three to swipe, two that match, one sharing with two). */
const FACES = GRADIENTS.length;

/** X serves 48px avatars by default, which look soft on dense screens. */
function sharp(src: string) {
  return src.replace(/_normal(\.\w+)$/, "_200x200$1");
}

function Face({ src, slot, className }: { src?: string; slot: number; className: string }) {
  return (
    <Avatar className={className}>
      {src && <AvatarImage src={sharp(src)} alt="" className="object-cover" />}
      <AvatarFallback className={`bg-gradient-to-br ${GRADIENTS[slot]}`} />
    </Avatar>
  );
}

function FindSketch({ faces }: { faces: string[] }) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex -space-x-3">
        {[0, 1, 2].map((i) => (
          <Face key={i} src={faces[i]} slot={i} className="size-11 border-2 border-card" />
        ))}
      </div>
      <div className="space-y-2">
        <span className="block h-2.5 w-20 rounded-full bg-foreground/20" />
        <div className="flex gap-1.5">
          <span className="h-4 w-10 rounded-full bg-primary/25" />
          <span className="h-4 w-12 rounded-full bg-highlight/25" />
        </div>
      </div>
      <span className="bg-brand ml-auto grid size-9 place-items-center rounded-full text-white shadow-lg shadow-primary/30">
        <Handshake className="size-4" />
      </span>
    </div>
  );
}

function ShareSketch() {
  return (
    <div className="flex w-full items-center gap-2">
      <div className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-border bg-background/60 px-3">
        <Link2 className="size-4 shrink-0 text-muted-foreground" />
        <span className="h-2 w-full max-w-28 rounded-full bg-foreground/20" />
      </div>
      <span className="bg-brand grid size-10 shrink-0 place-items-center rounded-xl text-white shadow-lg shadow-primary/30">
        <Send className="size-4" />
      </span>
    </div>
  );
}

function FeedSketch({ faces }: { faces: string[] }) {
  return (
    <div className="w-full space-y-2">
      {[3, 4].map((slot, i) => (
        <div key={slot} className="flex items-center gap-3 rounded-xl border border-border bg-background/60 px-3 py-2">
          <Face src={faces[slot]} slot={slot} className="size-7 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <span className={`block h-2 rounded-full bg-foreground/25 ${i ? "w-2/3" : "w-5/6"}`} />
            <span className={`block h-2 rounded-full bg-foreground/10 ${i ? "w-2/5" : "w-1/2"}`} />
          </div>
        </div>
      ))}
    </div>
  );
}

function FeatureGrid({ faces }: { faces: string[] }) {
  const features: { sketch: ReactNode; title: string; text: string }[] = [
    {
      sketch: <FindSketch faces={faces} />,
      title: "Find your people",
      text: "Founders in your niche, at your stage. The right people for your posts to reach.",
    },
    {
      sketch: <ShareSketch />,
      title: "Share your posts",
      text: "One click and your network sees your post while it's fresh.",
    },
    {
      sketch: <FeedSketch faces={faces} />,
      title: "Never miss theirs",
      text: "Following isn't seeing. One feed with your network's posts, so none get lost in the algorithm.",
    },
  ];
  return (
    <div className="mt-12 grid gap-5 md:grid-cols-3">
      {features.map(({ sketch, title, text }) => (
        <div key={title} className="card-soft flex flex-col overflow-hidden rounded-3xl">
          <div
            aria-hidden
            className="bg-glow flex h-36 items-center border-b border-border/60 bg-muted/40 px-6 select-none"
          >
            {sketch}
          </div>
          <div className="p-6">
            <p className="text-lg font-semibold">{title}</p>
            <p className="mt-1.5 text-muted-foreground">{text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* Step sketches */

function SwipeSketch({ faces }: { faces: string[] }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-8 place-items-center rounded-full border border-border bg-card text-muted-foreground">
        <X className="size-4" />
      </span>
      <div className="flex items-center -space-x-4">
        <Face src={faces[1]} slot={1} className="size-11 border-2 border-card opacity-70" />
        <Face src={faces[0]} slot={0} className="z-10 size-16 border-2 border-card shadow-lg" />
        <Face src={faces[2]} slot={2} className="size-11 border-2 border-card opacity-70" />
      </div>
      <span className="bg-brand grid size-8 place-items-center rounded-full text-white shadow-lg shadow-primary/30">
        <Handshake className="size-4" />
      </span>
    </div>
  );
}

function MatchSketch({ faces }: { faces: string[] }) {
  return (
    <div className="relative flex items-center -space-x-3">
      <Face src={faces[3]} slot={3} className="size-16 border-2 border-card shadow-lg" />
      <Face src={faces[4]} slot={4} className="size-16 border-2 border-card shadow-lg" />
      <span className="bg-brand absolute -bottom-1 left-1/2 z-10 grid size-7 -translate-x-1/2 place-items-center rounded-full text-white ring-2 ring-card">
        <Handshake className="size-3.5" />
      </span>
    </div>
  );
}

function SendSketch({ faces }: { faces: string[] }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative">
        <Face src={faces[5]} slot={5} className="size-16 border-2 border-card shadow-lg" />
        <span className="bg-brand absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full text-white ring-2 ring-card">
          <Send className="size-3.5" />
        </span>
      </div>
      <ArrowRight className="size-4 text-muted-foreground" />
      <div className="flex -space-x-3">
        <Face src={faces[6]} slot={6} className="size-11 border-2 border-card" />
        <Face src={faces[7]} slot={7} className="size-11 border-2 border-card" />
      </div>
    </div>
  );
}

function StepList({ faces }: { faces: string[] }) {
  const steps: { sketch: ReactNode; title: string; text: string }[] = [
    {
      sketch: <SwipeSketch faces={faces} />,
      title: "Swipe",
      text: "Founders in your niche. Pick the ones you want to grow with.",
    },
    {
      sketch: <MatchSketch faces={faces} />,
      title: "Match",
      text: "When they pick you too, they join your network.",
    },
    {
      sketch: <SendSketch faces={faces} />,
      title: "Share",
      text: "Share your posts with your network and see theirs every day.",
    },
  ];
  return (
    <ol className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-6">
      {/* The line that connects the three numbers (desktop). */}
      <span
        aria-hidden
        className="bg-brand absolute top-7 right-[16.66%] left-[16.66%] hidden h-0.5 opacity-50 md:block"
      />
      {steps.map(({ sketch, title, text }, i) => (
        <li key={title} className="relative flex flex-col items-center text-center">
          <span className="bg-brand relative z-10 grid size-14 place-items-center rounded-full font-mono text-xl font-semibold text-white shadow-lg shadow-primary/30 ring-8 ring-[color-mix(in_oklch,var(--muted)_60%,var(--background))]">
            {i + 1}
          </span>
          <div className="card-soft mt-6 w-full flex-1 rounded-2xl p-6">
            <div aria-hidden className="flex h-20 items-center justify-center select-none">
              {sketch}
            </div>
            <p className="mt-4 text-xl font-semibold">{title}</p>
            <p className="mt-1.5 text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Real member photos, newest first. Until enough members have joined, the host's own photo fills one more slot. */
async function getFaces() {
  await connection();
  const { avatars } = await getPublicStats();
  const faces = avatars.length < FACES ? [...avatars, `https://unavatar.io/x/${HOST_HANDLE}`] : avatars;
  return faces.slice(0, FACES);
}

/* Live islands: each must render inside <Suspense>. */

export async function Features() {
  return <FeatureGrid faces={await getFaces()} />;
}

export function FeaturesFallback() {
  return <FeatureGrid faces={[]} />;
}

export async function Steps() {
  return <StepList faces={await getFaces()} />;
}

export function StepsFallback() {
  return <StepList faces={[]} />;
}
