"use client";

import { useState, useTransition } from "react";
import { Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitPost, type ActionResult } from "@/app/my-posts/actions";
import { cn } from "@/lib/utils";

/**
 * "I just posted": paste the link to your new X post and your circle is notified.
 * The link is checked for free (your post, an original, under 24h), so only real posts notify anyone.
 */
export function SharePost({ circleSize }: { circleSize: number }) {
  const [url, setUrl] = useState("");
  const [busy, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setResult(null);
    startTransition(async () => {
      const res = await submitPost(url.trim());
      setResult(res);
      if (res.ok) setUrl("");
    });
  };

  return (
    <section className="card-soft rounded-2xl p-5">
      <div className="flex items-start gap-3">
        <span className="bg-brand grid size-10 shrink-0 place-items-center rounded-xl text-white">
          <Megaphone className="size-5" />
        </span>
        <div>
          <p className="font-semibold">Just posted on X? Tell your circle</p>
          <p className="text-sm text-muted-foreground">
            {circleSize > 0
              ? `${circleSize} ${circleSize === 1 ? "founder sees" : "founders see"} it right away and come to reply.`
              : "Once you follow each other with a match, they see your posts here and come to reply."}
          </p>
        </div>
      </div>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder="Paste the link to your post: https://x.com/you/status/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          inputMode="url"
          className="h-11"
        />
        <Button
          type="submit"
          disabled={busy || !url.trim()}
          className="bg-brand h-11 shrink-0 rounded-xl px-5 text-white hover:opacity-95"
        >
          {busy ? "Checking" : "Tell my circle"}
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted-foreground">On X: tap the share icon under your post → Copy link.</p>
      {result && (
        <p className={cn("mt-2 text-sm", result.ok ? "text-primary" : "text-destructive")}>{result.message}</p>
      )}
    </section>
  );
}
