"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Check, Clock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { XFollowButton } from "@/components/x-follow-button";
import type { MatchItem } from "@/lib/matches";
import { claimFollow, confirmFollow, type FollowResult } from "@/app/matches/actions";
import { cn } from "@/lib/utils";

function daysLeft(iso: string) {
  const d = Math.ceil((new Date(iso).getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  return d <= 1 ? "Ends today" : `${d} days left`;
}

/**
 * A new (open) or expired match. Open matches are only about following each other, in order:
 * the member who liked first follows first, then the other follows back. Then the match moves to the circle.
 */
export function MatchRow({ m }: { m: MatchItem }) {
  const o = m.other;
  return (
    <div
      className={cn(
        "card-soft rounded-2xl p-4 sm:p-5",
        m.status === "expired" && "opacity-60",
        m.isNew && "ring-2 ring-primary/50",
      )}
    >
      <div className="flex items-center gap-4">
        <Avatar className="size-14 shrink-0">
          {o.avatarUrl && <AvatarImage src={o.avatarUrl} alt="" />}
          <AvatarFallback>{o.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <Link href={`/u/${o.handle}`} className="font-semibold hover:underline">
            {o.displayName || `@${o.handle}`}
          </Link>
          <p className="text-sm text-muted-foreground">
            @{o.handle}
            {m.isNew && (
              <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                New match
              </span>
            )}
          </p>
          {o.oneLiner && <p className="mt-0.5 truncate text-sm">{o.oneLiner}</p>}
        </div>
        {m.status === "open" && (
          <span className="hidden shrink-0 items-center gap-1 text-xs text-muted-foreground sm:inline-flex">
            <Clock className="size-3.5" /> {daysLeft(m.expiresAt)}
          </span>
        )}
      </div>

      {m.status === "open" ? (
        <FollowEachOther m={m} />
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">You didn&apos;t follow each other within 7 days.</p>
      )}
    </div>
  );
}

function FollowEachOther({ m }: { m: MatchItem }) {
  const o = m.other;
  const [busy, startTransition] = useTransition();
  const [msg, setMsg] = useState<FollowResult | null>(null);

  const run = (fn: () => Promise<FollowResult>) =>
    startTransition(async () => {
      setMsg(await fn());
    });

  // iStarted is null for old matches without a recorded initiator: then there is no order.
  const myTurn = !m.iFollowed && !m.iClaimed && (m.iStarted !== false || m.theyFollowed);
  const followIntent = `https://x.com/intent/follow?screen_name=${encodeURIComponent(o.handle)}`;

  let body: React.ReactNode;
  if (m.theyClaimed) {
    // They say they followed me: I confirm. If it's my turn next, confirming also opens X to follow back.
    const followBack = !m.iFollowed && !m.iClaimed;
    body = (
      <>
        <p className="text-sm font-medium">@{o.handle} says they followed you</p>
        <p className="mt-1 text-xs text-muted-foreground">Check your X notifications, then confirm.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Button
            className="bg-brand h-11 flex-1 rounded-full text-white hover:opacity-95"
            disabled={busy}
            onClick={() => {
              if (followBack) window.open(followIntent, "_blank", "noopener,noreferrer");
              run(() => confirmFollow(m.id, true));
            }}
          >
            <Check /> {followBack ? "Confirm & follow back" : "Yes, they follow me"}
          </Button>
          <Button
            variant="outline"
            className="h-11 rounded-full bg-card px-5"
            disabled={busy}
            onClick={() => run(() => confirmFollow(m.id, false))}
          >
            Not yet
          </Button>
        </div>
      </>
    );
  } else if (myTurn) {
    body = (
      <>
        <p className="text-sm font-medium">
          {m.theyFollowed ? `@${o.handle} follows you. Follow back` : "You tapped Match first, so you follow first"}
        </p>
        <ol className="mt-3 space-y-2">
          <li className="flex items-center gap-3">
            <StepNo n={1} />
            <XFollowButton handle={o.handle} className="flex-1 sm:flex-none" />
          </li>
          <li className="flex items-center gap-3">
            <StepNo n={2} />
            <Button
              variant="outline"
              className="h-11 flex-1 rounded-full bg-card px-5 sm:flex-none"
              disabled={busy}
              onClick={() => run(() => claimFollow(m.id))}
            >
              <Check /> I followed
            </Button>
          </li>
        </ol>
      </>
    );
  } else if (m.iClaimed) {
    body = (
      <p className="text-sm">
        Waiting for @{o.handle} to confirm your follow.
        <span className="block text-xs text-muted-foreground">They see it in the app and on X.</span>
      </p>
    );
  } else if (m.iFollowed) {
    body = <p className="text-sm">Waiting for @{o.handle} to follow you back. Then they join your circle.</p>;
  } else {
    body = (
      <p className="text-sm">
        @{o.handle} tapped Match first, so they follow first.
        <span className="block text-xs text-muted-foreground">You&apos;ll confirm it here, then follow back.</span>
      </p>
    );
  }

  return (
    <div className="mt-4 rounded-xl bg-muted/70 p-4">
      <div className="mb-3 flex justify-end gap-3 text-xs">
        <Status done={m.iFollowed} label="You" />
        <Status done={m.theyFollowed} label={`@${o.handle}`} />
      </div>
      {body}
      {msg && <p className={cn("mt-3 text-sm", msg.ok ? "text-primary" : "text-destructive")}>{msg.message}</p>}
    </div>
  );
}

function StepNo({ n }: { n: number }) {
  return (
    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-card text-xs font-semibold text-muted-foreground">
      {n}
    </span>
  );
}

export function Status({ done, label }: { done: boolean; label: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", done ? "text-primary" : "text-muted-foreground")}>
      <span
        className={cn(
          "grid size-4 place-items-center rounded-full",
          done ? "bg-primary text-primary-foreground" : "border border-border",
        )}
      >
        {done && <Check className="size-3" />}
      </span>
      {label}
    </span>
  );
}
