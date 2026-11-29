"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Handshake, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MemberCard, type MemberCardData } from "@/components/member-card";
import type { DeckItem } from "@/lib/network";
import { NETWORK_GOAL } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { swipe } from "@/app/swipe/actions";

function toCard(d: DeckItem): MemberCardData {
  return {
    handle: d.handle,
    avatarUrl: d.avatar_url,
    displayName: d.name,
    oneLiner: null,
    website: null,
    stage: null,
    bio: d.bio,
    niches: d.niches,
    lookingFor: [],
    sharedNiches: d.shared_niches,
  };
}

/**
 * One founder at a time: Match or Skip. When both pick Match, they join each other's network.
 * The progress bar counts up to 5 matches, the point where the network is "live".
 */
export function SwipeDeck({ items, initialMatches }: { items: DeckItem[]; initialMatches: number }) {
  const [i, setI] = useState(0);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [matches, setMatches] = useState(initialMatches);
  const [leaving, setLeaving] = useState<"like" | "skip" | null>(null);
  const [matched, setMatched] = useState<DeckItem | null>(null);
  const item = items[i];
  const next = items[i + 1];

  const decide = (like: boolean) => {
    if (!item || busy || leaving || matched) return;
    setError(null);
    setLeaving(like ? "like" : "skip");
    startTransition(async () => {
      // Save and play the fade-out at the same time.
      const [res] = await Promise.all([swipe(item.id, like), new Promise((r) => setTimeout(r, 560))]);
      setLeaving(null);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      if (res.matched) {
        setMatches((n) => n + 1);
        setMatched(item);
      }
      setI((x) => x + 1);
    });
  };

  const decideRef = useRef(decide);
  useEffect(() => {
    decideRef.current = decide;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowLeft") decideRef.current(false);
      if (e.key === "ArrowRight") decideRef.current(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[352px] space-y-5 overflow-x-clip">
      <Progress matches={matches} />

      {!item ? (
        <div className="space-y-3 rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="font-medium">You have seen everyone</p>
          <p className="text-sm text-muted-foreground">
            New founders join every day. Check back tomorrow. Founders you picked can still match with you.
          </p>
          <Button asChild variant="outline">
            <Link href="/home">Go to your feed</Link>
          </Button>
        </div>
      ) : (
        <>
          {item.liked_me && (
            <p className="flex items-center justify-center gap-1.5 text-sm font-medium text-primary">
              <Handshake className="size-4" /> Wants to match with you.
            </p>
          )}
          {/* Card stack: the next card waits underneath; the current one fades away on top of it. */}
          <div className="grid">
            {next && (
              <div
                key={next.id}
                aria-hidden
                className={cn(
                  "pointer-events-none z-0 transition-[scale,opacity] duration-500 ease-out [grid-area:1/1]",
                  leaving ? "scale-100 opacity-100" : "scale-[0.96] opacity-70",
                )}
              >
                <div className="rounded-[26px] border-[3px] border-white/15 bg-background p-2">
                  <MemberCard m={toCard(next)} spotlight />
                </div>
              </div>
            )}
            <div
              key={item.id}
              className={cn(
                "relative z-10 [grid-area:1/1]",
                leaving === "like" && "card-leave-like",
                leaving === "skip" && "card-leave-skip",
              )}
            >
              {/* Picture frame: brand gradient border, a dark gap, then the card. */}
              <div className="bg-brand rounded-[26px] p-[3px] shadow-[0_0_40px_-8px] shadow-primary/50">
                <div className="rounded-[23px] bg-background p-2">
                  <MemberCard m={toCard(item)} spotlight />
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="h-12 rounded-xl bg-card text-base"
              disabled={busy || !!leaving}
              onClick={() => decide(false)}
            >
              <X /> Skip
            </Button>
            <Button
              className="bg-brand h-12 rounded-xl text-base text-white shadow-lg shadow-primary/25 hover:opacity-95"
              disabled={busy || !!leaving}
              onClick={() => decide(true)}
            >
              <Handshake /> Match
            </Button>
          </div>
          {error && <p className="text-center text-sm text-destructive">{error}</p>}
          <p className="hidden text-center text-xs text-muted-foreground lg:block">← skip · → match</p>
        </>
      )}

      {matched && <MatchOverlay other={matched} matches={matches} onClose={() => setMatched(null)} />}
    </div>
  );
}

/** "3 of 5 matches. Keep swiping." until the network is live. */
function Progress({ matches }: { matches: number }) {
  if (matches >= NETWORK_GOAL) {
    return (
      <div className="card-soft space-y-3 rounded-2xl p-4 text-center">
        <p className="text-sm font-medium">Your network is live. Share your first post.</p>
        <Button asChild size="sm" className="bg-brand text-white hover:opacity-95">
          <Link href="/home">
            Share a post <ArrowRight />
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-center text-sm">
        <span className="font-semibold text-primary">
          {matches} of {NETWORK_GOAL} matches.
        </span>{" "}
        <span className="text-muted-foreground">Keep swiping.</span>
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={NETWORK_GOAL}
        aria-valuenow={matches}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="bg-brand h-full rounded-full transition-[width] duration-500"
          style={{ width: `${(matches / NETWORK_GOAL) * 100}%` }}
        />
      </div>
    </div>
  );
}

function MatchOverlay({ other, matches, onClose }: { other: DeckItem; matches: number; onClose: () => void }) {
  const live = matches >= NETWORK_GOAL;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="It's a match"
      className="animate-in fade-in fixed inset-0 z-50 grid place-items-center bg-background/85 p-4 backdrop-blur-sm duration-200"
      onClick={onClose}
    >
      <div
        className="animate-in zoom-in-90 relative w-full max-w-sm overflow-hidden rounded-3xl border border-primary/40 bg-card p-8 text-center shadow-2xl shadow-primary/25 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-glow pointer-events-none absolute inset-0" />
        <div className="relative space-y-5">
          <span className="bg-brand mx-auto grid size-12 animate-bounce place-items-center rounded-full text-white">
            <Sparkles className="size-6" />
          </span>
          <p className="text-3xl font-semibold tracking-tight">It&apos;s a match</p>
          <Avatar className="mx-auto size-24 border-4 border-card shadow-xl shadow-primary/25">
            {other.avatar_url && <AvatarImage src={other.avatar_url} alt="" />}
            <AvatarFallback className="text-3xl">{other.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">@{other.handle}</span> matched with you and joined your network.
          </p>
          {live ? (
            <>
              <p className="font-medium">Your network is live. Share your first post.</p>
              <Button asChild className="bg-brand h-11 w-full rounded-xl text-base text-white hover:opacity-95">
                <Link href="/home">
                  Share a post <ArrowRight />
                </Link>
              </Button>
              <Button variant="ghost" className="w-full text-muted-foreground" onClick={onClose}>
                Keep swiping
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm">
                <span className="font-semibold text-primary">
                  {matches} of {NETWORK_GOAL} matches.
                </span>{" "}
                <span className="text-muted-foreground">Keep swiping.</span>
              </p>
              <Button className="bg-brand h-11 w-full rounded-xl text-base text-white hover:opacity-95" onClick={onClose}>
                Keep swiping
              </Button>
              <Button asChild variant="ghost" className="w-full text-muted-foreground">
                <Link href="/network">See your network</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
