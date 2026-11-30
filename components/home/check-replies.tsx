"use client";

import { useState, useTransition } from "react";
import { CheckCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkMyReplies, type ShareResult } from "@/app/home/actions";
import { ReconnectButton } from "@/components/home/share-card";

/** "I replied, check my replies": reads the member's recent replies on X and credits the ones to queue posts. */
export function CheckReplies() {
  const [busy, startTransition] = useTransition();
  const [result, setResult] = useState<ShareResult | null>(null);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => {
          setResult(null);
          startTransition(async () => setResult(await checkMyReplies()));
        }}
        className="h-9 rounded-xl bg-card px-4"
      >
        {busy ? <Loader2 className="animate-spin" /> : <CheckCheck />} I replied, check my replies
      </Button>
      {result && (
        <div className="space-y-2">
          <p role="status" className={result.ok ? "text-sm text-primary" : "text-sm text-destructive"}>
            {result.message}
          </p>
          {result.reconnect && <ReconnectButton />}
        </div>
      )}
    </div>
  );
}
