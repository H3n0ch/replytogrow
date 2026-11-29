"use client";

import { useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NOTE_MAX } from "@/lib/profile";
import { sharePost } from "@/app/home/actions";

/** "Share today's post": paste the link to one of your own X posts, add an optional note. One per day. */
export function ShareCard({ handle }: { handle: string }) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [busy, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim() || busy) return;
    setResult(null);
    startTransition(async () => {
      const res = await sharePost(url, note);
      setResult(res);
      if (res.ok) {
        setUrl("");
        setNote("");
      }
    });
  }

  return (
    <form onSubmit={submit} className="card-soft space-y-3 rounded-2xl p-5">
      <div>
        <h2 className="font-semibold">Share today&apos;s post</h2>
        <p className="text-sm text-muted-foreground">Paste the link to one of your own X posts. One per day.</p>
      </div>
      <Input
        aria-label="Link to your X post"
        placeholder={`https://x.com/${handle}/status/...`}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        inputMode="url"
        autoComplete="off"
        className="h-10"
      />
      <div className="relative">
        <Input
          aria-label="Note (optional)"
          placeholder="Add a note (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={NOTE_MAX}
          className="h-10 pr-16"
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs text-muted-foreground">
          {note.length}/{NOTE_MAX}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={busy || !url.trim()}
          className="bg-brand h-10 rounded-xl px-4 text-white shadow-md shadow-primary/25 hover:opacity-95"
        >
          {busy ? <Loader2 className="animate-spin" /> : <Send />} Share with my network
        </Button>
        {result && (
          <p role="status" className={result.ok ? "text-sm text-primary" : "text-sm text-destructive"}>
            {result.message}
          </p>
        )}
      </div>
    </form>
  );
}
