"use client";

import { useState, useTransition } from "react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MAX_NICHES, MIN_NICHES, NICHES } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { saveNiches } from "@/app/onboarding/actions";

/** Pick 1 to 3 niches. They decide who shows up first in the swipe deck and in the feed. */
export function NichePicker({ initial, isEdit }: { initial: string[]; isEdit: boolean }) {
  const [picked, setPicked] = useState<string[]>(initial.filter((n) => (NICHES as readonly string[]).includes(n)));
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const full = picked.length >= MAX_NICHES;

  const toggle = (n: string) => {
    setError(null);
    setPicked((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : cur.length >= MAX_NICHES ? cur : [...cur, n]));
  };

  const submit = () =>
    startTransition(async () => {
      const res = await saveNiches(picked);
      if (res && !res.ok) setError(res.message);
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2.5">
        {NICHES.map((n) => {
          const on = picked.includes(n);
          return (
            <button
              key={n}
              type="button"
              aria-pressed={on}
              disabled={!on && full}
              onClick={() => toggle(n)}
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-base transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40",
                on
                  ? "bg-brand border-transparent font-medium text-white shadow-md shadow-primary/25"
                  : "border-border bg-card text-foreground/80 hover:border-primary/50 hover:text-foreground",
              )}
            >
              {on && <Check className="size-4" />}
              {n}
            </button>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">
        {picked.length} of {MAX_NICHES} picked. Choose at least {MIN_NICHES}.
      </p>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button
        size="lg"
        disabled={busy || picked.length < MIN_NICHES}
        onClick={submit}
        className="bg-brand h-12 rounded-xl px-6 text-base text-white shadow-lg shadow-primary/25 hover:opacity-95"
      >
        {busy ? <Loader2 className="animate-spin" /> : null}
        {isEdit ? "Save niches" : "Continue"}
        {!busy && <ArrowRight />}
      </Button>
    </div>
  );
}
