"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Withdrawal waiver checkbox (required) and the pay button.
 * POSTs to /api/checkout, which stores the waiver timestamp and returns the Dodo checkout url.
 * While spots are free there is nothing to buy: no checkbox, and the same POST grants access.
 */
export function PayPanel({ label, free = false }: { label: string; free?: boolean }) {
  const [agreed, setAgreed] = useState(free);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    if (!agreed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(free ? {} : { waiver: true }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setError(data.error ?? (free ? "Could not join. Try again." : "Checkout failed. Try again."));
        setBusy(false);
        return;
      }
      window.location.assign(data.url); // stay busy while the checkout page loads
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {!free && (
        <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground/90">
          <input
            type="checkbox"
            required
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
          />
          <span>I agree that access starts immediately and I lose my 14-day withdrawal right.</span>
        </label>
      )}
      <Button
        type="button"
        size="lg"
        disabled={!agreed || busy}
        onClick={pay}
        className="bg-brand h-12 w-full rounded-xl text-base text-white shadow-lg shadow-primary/25 hover:opacity-95"
      >
        {busy ? (
          <>
            <Loader2 className="animate-spin" /> {free ? "Getting you in" : "Opening secure checkout"}
          </>
        ) : (
          <>
            {label} <ArrowRight />
          </>
        )}
      </Button>
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
