import { Handshake, Send, Sparkles, X } from "lucide-react";
import { MemberCard, type MemberCardData } from "@/components/member-card";

/** Illustrative sample card. Not a real member, so the hero works before anyone joins. */
const SAMPLE: MemberCardData = {
  handle: "your_next_match",
  avatarUrl: null,
  displayName: "Your next match",
  oneLiner: null,
  website: null,
  stage: null,
  bio: "Building a tool founders actually love. Shipping in public from day one.",
  niches: ["SaaS", "AI", "Indie hacking"],
  lookingFor: [],
  sharedNiches: ["SaaS"],
};

/** Static product preview for the hero: a card deck with Match/Skip and two floating notifications. */
export function HeroPreview() {
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-sm select-none">
      {/* cards stacked behind */}
      <div className="absolute inset-x-6 top-6 bottom-16 rotate-6 rounded-2xl border border-border bg-card shadow-lg" />
      <div className="absolute inset-x-3 top-3 bottom-16 -rotate-3 rounded-2xl border border-border bg-card shadow-lg" />

      <div className="relative">
        <MemberCard m={SAMPLE} />
        <div className="mt-4 grid grid-cols-2 gap-3">
          <span className="flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium text-muted-foreground shadow-sm">
            <X className="size-4" /> Skip
          </span>
          <span className="bg-brand flex h-12 items-center justify-center gap-2 rounded-xl font-medium text-white shadow-lg shadow-primary/25">
            <Handshake className="size-4" /> Match
          </span>
        </div>
      </div>

      {/* floating notifications */}
      <div className="absolute -top-5 -left-4 flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-sm font-medium shadow-xl sm:-left-10">
        <span className="bg-brand grid size-6 place-items-center rounded-full text-white">
          <Sparkles className="size-3.5" />
        </span>
        It&apos;s a match
      </div>
      <div className="absolute -right-3 bottom-24 flex items-center gap-2 rounded-2xl border border-border bg-card px-3 py-2 text-sm shadow-xl sm:-right-10">
        <span className="grid size-7 place-items-center rounded-full bg-highlight/15 text-highlight">
          <Send className="size-4" />
        </span>
        <span>
          <span className="font-medium">Post shared</span>
          <span className="block text-xs text-muted-foreground">Your network sees it</span>
        </span>
      </div>
    </div>
  );
}
