"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const EVERY_MS = 2000;
const GIVE_UP_MS = 30000;

/**
 * Back from checkout, but the webhook has not marked the member as paid yet.
 * Asks /api/me every 2 seconds for up to 30 seconds, then reloads /swipe once access is there.
 */
export function ConfirmingPayment() {
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (timedOut) return;
    let stop = false;
    const started = Date.now();
    const check = async () => {
      try {
        const res = await fetch("/api/me", { cache: "no-store" });
        const data = (await res.json()) as { paid?: boolean };
        if (stop) return;
        if (data.paid) {
          window.location.replace("/swipe");
          return;
        }
      } catch {
        // offline for a moment: keep trying until the time is up
      }
      if (stop) return;
      if (Date.now() - started >= GIVE_UP_MS) setTimedOut(true);
      else timer = setTimeout(check, EVERY_MS);
    };
    let timer = setTimeout(check, EVERY_MS);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [timedOut]);

  return (
    <div
      role="status"
      className="mx-auto max-w-md space-y-4 rounded-3xl border border-primary/40 bg-card p-8 text-center shadow-2xl shadow-primary/10"
    >
      {timedOut ? (
        <>
          <p className="text-lg font-medium">Still waiting for your payment</p>
          <p className="text-muted-foreground">
            It can take a minute to arrive. If you paid, check again. If you closed the checkout, you can go back to it.
          </p>
          <Button className="h-11 w-full rounded-xl" onClick={() => setTimedOut(false)}>
            Check again
          </Button>
          <Button asChild variant="ghost" className="w-full text-muted-foreground">
            <Link href="/onboarding/pay">Back to checkout</Link>
          </Button>
        </>
      ) : (
        <>
          <Loader2 className="mx-auto size-8 animate-spin text-primary" />
          <p className="text-lg font-medium">Confirming payment</p>
          <p className="text-muted-foreground">This takes a few seconds. Your swipe deck opens right after.</p>
        </>
      )}
    </div>
  );
}
