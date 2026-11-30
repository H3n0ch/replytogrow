"use client";

import { useState, useTransition } from "react";
import { Link2, Loader2, LogIn, Send, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NOTE_MAX } from "@/lib/profile";
import { shareLatestPost, sharePost, type ShareResult } from "@/app/home/actions";
import { TweetEmbed } from "@/components/home/tweet-embed";

/**
 * "Share my latest post": one click reads the member's newest X post and puts it in the reply queue.
 * Pasting a link stays available for an older post. Each share costs 1 credit (2 replies).
 */
export function ShareCard({
  handle,
  credits,
  progress,
  unlimited,
}: {
  handle: string;
  credits: number;
  progress: number;
  unlimited: boolean;
}) {
  const [url, setUrl] = useState("");
  const [note, setNote] = useState("");
  const [pasting, setPasting] = useState(false);
  const [busy, startTransition] = useTransition();
  const [result, setResult] = useState<ShareResult | null>(null);
  const canPost = unlimited || credits > 0;

  function run(action: () => Promise<ShareResult>) {
    if (busy) return;
    setResult(null);
    startTransition(async () => {
      const res = await action();
      setResult(res);
      if (res.ok) {
        setUrl("");
        setNote("");
      }
    });
  }

  function submitLink(e: React.FormEvent) {
    e.preventDefault();
    if (url.trim()) run(() => sharePost(url, note));
  }

  return (
    <div className="card-soft space-y-3 rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Share your post</h2>
          <p className="text-sm text-muted-foreground">Give 2 replies, get 2 replies. Every post gets answered.</p>
        </div>
        <span className="rounded-full bg-secondary px-2.5 py-1 font-mono text-xs text-secondary-foreground">
          {unlimited ? "Unlimited posts" : `${credits} ${credits === 1 ? "post" : "posts"} · ${progress}/2 replies`}
        </span>
      </div>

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

      {pasting && (
        <form onSubmit={submitLink} className="flex gap-2">
          <Input
            aria-label="Link to your X post"
            placeholder={`https://x.com/${handle}/status/...`}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            inputMode="url"
            autoComplete="off"
            className="h-10"
          />
          <Button type="submit" variant="outline" disabled={busy || !url.trim() || !canPost} className="h-10 rounded-xl">
            <Send /> Share
          </Button>
        </form>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          onClick={() => run(() => shareLatestPost(note))}
          disabled={busy || !canPost}
          className="bg-brand h-10 rounded-xl px-4 text-white shadow-md shadow-primary/25 hover:opacity-95"
        >
          {busy ? <Loader2 className="animate-spin" /> : <Zap />} Share my latest post
        </Button>
        {!pasting && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setPasting(true)} className="text-muted-foreground">
            <Link2 /> Or paste a link
          </Button>
        )}
      </div>

      {!canPost && (
        <p className="text-sm text-muted-foreground">
          Reply to {2 - progress} more {2 - progress === 1 ? "post" : "posts"} below to share your next one.
        </p>
      )}

      {result && (
        <div className="space-y-3">
          <p role="status" className={result.ok ? "text-sm text-primary" : "text-sm text-destructive"}>
            {result.message}
          </p>
          {result.reconnect && <ReconnectButton />}
          {result.ok && result.url && <TweetEmbed url={result.url} />}
        </div>
      )}
    </div>
  );
}

export function ReconnectButton() {
  return (
    <Button asChild variant="outline" size="sm" className="rounded-lg">
      {/* Full page navigation: the OAuth start route redirects to X. */}
      <a href="/api/auth/x/start">
        <LogIn /> Sign in with X again
      </a>
    </Button>
  );
}
