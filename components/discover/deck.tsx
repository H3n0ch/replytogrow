"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Compass, ExternalLink, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MemberCard } from "@/components/member-card";
import type { DeckItem, GuideCard } from "@/lib/cards";
import { cn } from "@/lib/utils";
import { dismissGuide, swipe } from "@/app/discover/actions";
import { XFollowButton } from "@/components/x-follow-button";

function timeAgo(iso: string | null) {
  if (!iso) return "";
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

/**
 * One founder at a time: Match or Skip. When both tap Match, it is a match.
 * A match never stops the deck: a toast announces it and the next card is already there.
 * Before the first card, new members see the host's optional "Your guide" card once (follow or skip).
 */
export function DiscoverDeck({ items, guide }: { items: DeckItem[]; guide: GuideCard | null }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [busy, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [matches, setMatches] = useState(0);
  const [leaving, setLeaving] = useState<"like" | "skip" | null>(null);
  const [showGuide, setShowGuide] = useState(Boolean(guide));
  const [guideLeaving, setGuideLeaving] = useState<"follow" | "skip" | null>(null);
  const item = items[i];
  const next = items[i + 1];

  const leaveGuide = (how: "follow" | "skip") => {
    if (guideLeaving) return;
    setGuideLeaving(how);
    void dismissGuide();
    setTimeout(() => {
      setShowGuide(false);
      setGuideLeaving(null);
    }, 560);
  };

  const decide = (like: boolean) => {
    if (showGuide) {
      if (!like) leaveGuide("skip"); // ← skips the guide card; following only by clicking the button
      return;
    }
    if (!item || busy || leaving) return;
    setError(null);
    setLeaving(like ? "like" : "skip");
    startTransition(async () => {
      // Save and play the fade-out at the same time.
      const [res] = await Promise.all([swipe(item.memberId, like), new Promise((r) => setTimeout(r, 560))]);
      setLeaving(null);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      if (res.matched) {
        setMatches((n) => n + 1);
        toast.success(`It's a match with @${item.card.handle}!`, {
          description: "They tapped Match first, so they follow you first. Then you follow back in Matches.",
          action: { label: "Matches", onClick: () => router.push("/matches") },
        });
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

  if (showGuide && guide) {
    return <GuideStep guide={guide} next={items[0]} leaving={guideLeaving} onLeave={leaveGuide} />;
  }

  if (items.length === 0) {
    return (
      <Empty
        title="No new founders right now"
        text="You have seen everyone for now. Share your card on X so more founders join."
      />
    );
  }
  if (!item) {
    return <Empty title="You have seen everyone" text="New founders join every day. Check back tomorrow." />;
  }

  const { card } = item;
  // Around the card: things the card itself does not show. Stacked under the card on small screens.
  const about = (
    <aside className="space-y-4">
      {card.sharedNiches && card.sharedNiches.length > 0 && (
        <Panel title="Why you might click">
          <p className="text-sm">
            You both post about{" "}
            <span className="font-medium text-primary">{card.sharedNiches.slice(0, 2).join(" and ")}</span>.
          </p>
        </Panel>
      )}
      <Panel title="How matching works">
        <ol className="space-y-2 text-sm">
          {[
            "Tap Match on the founders you want to grow with.",
            "When they tap Match too, it's a match.",
            "Reply to each other's posts on X and earn points.",
          ].map((t, n) => (
            <li key={t} className="flex gap-2">
              <span className="bg-brand grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold text-white">
                {n + 1}
              </span>
              {t}
            </li>
          ))}
        </ol>
      </Panel>
    </aside>
  );

  const posts = (
    <aside className="space-y-4">
      <Panel title={item.post ? `Latest post · ${timeAgo(item.post.postedAt)}` : "Latest post"}>
        {item.post ? (
          <>
            <p className="line-clamp-6 text-sm whitespace-pre-line">{item.post.text}</p>
            <a
              href={item.post.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-sm text-primary hover:underline"
            >
              Open on X <ExternalLink className="size-3" />
            </a>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">No post shared yet.</p>
        )}
      </Panel>
      <div className="flex gap-4 px-1 text-sm">
        <a
          href={`https://x.com/${card.handle}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          See them on X <ExternalLink className="size-3" />
        </a>
        <Link href={`/u/${card.handle}`} className="text-primary hover:underline">
          Profile
        </Link>
      </div>
    </aside>
  );

  return (
    <div className="overflow-x-clip">
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_minmax(0,352px)_1fr] lg:gap-8">
        <div
          key={`about-${card.handle}`}
          className="animate-in fade-in order-2 mx-auto w-full max-w-[352px] duration-300 lg:order-1 lg:max-w-none"
        >
          {about}
        </div>

        <div className="order-1 mx-auto w-full max-w-[352px] space-y-4 lg:order-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {i + 1} of {items.length}
              {matches > 0 && (
                <span className="ml-2 font-medium text-primary">
                  · {matches} {matches === 1 ? "match" : "matches"} so far
                </span>
              )}
            </span>
            {item.isNew && (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-primary">
                <Sparkles className="size-3" /> New this week
              </span>
            )}
          </div>
          {/* Card stack: the next card waits underneath; the current one fades away on top of it. */}
          <div className="grid">
            {next && (
              <div
                key={next.card.handle}
                aria-hidden
                className={cn(
                  "pointer-events-none z-0 transition-[scale,opacity] duration-500 ease-out [grid-area:1/1]",
                  leaving ? "scale-100 opacity-100" : "scale-[0.96] opacity-70",
                )}
              >
                <div className="rounded-[26px] border-[3px] border-white/15 bg-background p-2">
                  <MemberCard m={next.card} spotlight />
                </div>
              </div>
            )}
            <div
              key={card.handle}
              className={cn(
                "relative z-10 [grid-area:1/1]",
                leaving === "like" && "card-leave-like",
                leaving === "skip" && "card-leave-skip",
              )}
            >
              {/* Picture frame: brand gradient border, a dark gap, then the card. */}
              <div className="bg-brand rounded-[26px] p-[3px] shadow-[0_0_40px_-8px] shadow-primary/50">
                <div className="rounded-[23px] bg-background p-2">
                  <MemberCard m={card} spotlight />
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
              Match
            </Button>
          </div>
          {error && <p className="text-center text-sm text-destructive">{error}</p>}
          <p className="hidden text-center text-xs text-muted-foreground lg:block">← skip · → match</p>
        </div>

        <div
          key={`posts-${card.handle}`}
          className="animate-in fade-in order-3 mx-auto w-full max-w-[352px] duration-300 lg:max-w-none"
        >
          {posts}
        </div>
      </div>
    </div>
  );
}

/** The host's "Your guide" card: optional follow, shown once before the first real card. */
function GuideStep({
  guide,
  next,
  leaving,
  onLeave,
}: {
  guide: GuideCard;
  next: DeckItem | undefined;
  leaving: "follow" | "skip" | null;
  onLeave: (how: "follow" | "skip") => void;
}) {
  const handle = guide.card.handle;
  return (
    <div className="mx-auto w-full max-w-[352px] space-y-4">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1 rounded-full bg-highlight/15 px-2.5 py-0.5 font-medium text-highlight">
          <Compass className="size-3" /> Club founder
        </span>
        <span>Optional</span>
      </div>
      <div className="relative">
        {/* The first real card only appears (out of the layout) while the guide card leaves. */}
        {next && leaving && (
          <div
            aria-hidden
            className="animate-in fade-in zoom-in-95 pointer-events-none absolute inset-x-0 top-0 z-0 duration-500"
          >
            <div className="rounded-[26px] border-[3px] border-white/15 bg-background p-2">
              <MemberCard m={next.card} spotlight />
            </div>
          </div>
        )}
        <div
          className={cn(
            "relative z-10",
            leaving === "follow" && "card-leave-like",
            leaving === "skip" && "card-leave-skip",
          )}
        >
          {/* Green frame: clearly different from the blue→green Match cards. */}
          <div className="rounded-[26px] bg-highlight p-[3px] shadow-[0_0_40px_-8px] shadow-highlight/50">
            <div className="rounded-[23px] bg-background p-2">
              <MemberCard m={guide.card} spotlight />
            </div>
          </div>
        </div>
      </div>
      <div className={cn("space-y-4 transition-opacity duration-300", leaving && "opacity-0")}>
      <p className="text-center text-sm text-pretty text-muted-foreground">
        @{handle} started this club and is growing from zero too. Replies to every member&apos;s first post.
        Following is optional.
      </p>
      <div className="space-y-2">
        <span
          onClickCapture={() => onLeave("follow")}
          className={cn("block", leaving && "pointer-events-none opacity-60")}
        >
          <XFollowButton handle={handle} className="h-12 w-full rounded-xl text-base" />
        </span>
        <Button
          variant="ghost"
          className="h-11 w-full rounded-xl text-muted-foreground"
          disabled={!!leaving}
          onClick={() => onLeave("skip")}
        >
          <X /> Skip for now
        </Button>
      </div>
      </div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card-soft rounded-2xl p-4">
      <h3 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

/** Paste box for the reply link. Posts to /api/replies and shows the verdict. */
export function ReplyLinkForm() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/replies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as { status?: string; message?: string; error?: string };
      if (data.status === "pending") {
        setResult({ ok: true, text: data.message ?? "Verified." });
        setUrl("");
      } else {
        setResult({ ok: false, text: data.message ?? data.error ?? "Something went wrong." });
      }
    } catch {
      setResult({ ok: false, text: "Network error. Try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex gap-2">
        <Input
          placeholder="https://x.com/you/status/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          inputMode="url"
        />
        <Button type="submit" disabled={busy || !url.trim()}>
          {busy ? "Checking" : "Verify"}
        </Button>
      </div>
      {result && (
        <p className={result.ok ? "text-sm text-primary" : "text-sm text-destructive"}>{result.text}</p>
      )}
    </form>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="space-y-3 rounded-2xl border border-dashed border-border p-8 text-center">
      <p className="font-medium">{title}</p>
      <p className="text-sm text-muted-foreground">{text}</p>
      <Button asChild variant="outline">
        <Link href="/onboarding?step=live">Share my card</Link>
      </Button>
    </div>
  );
}
