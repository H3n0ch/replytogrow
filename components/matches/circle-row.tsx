import Link from "next/link";
import { Bell, Check, ExternalLink, MessageSquareReply } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ReplyLinkForm } from "@/components/discover/deck";
import type { MatchItem } from "@/lib/matches";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";

/** A member of my circle (both follows confirmed): their newest shared post and my reply to it. */
export function CircleRow({ m, canScore }: { m: MatchItem; canScore: boolean }) {
  const o = m.other;
  const fresh = m.post && !m.repliedToLatest;
  return (
    <div className={cn("card-soft rounded-2xl p-4 sm:p-5", fresh && "ring-2 ring-primary/40")}>
      <div className="flex items-center gap-3">
        <Avatar className="size-11 shrink-0">
          {o.avatarUrl && <AvatarImage src={o.avatarUrl} alt="" />}
          <AvatarFallback>{o.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <Link href={`/u/${o.handle}`} className="font-semibold hover:underline">
            {o.displayName || `@${o.handle}`}
          </Link>
          <p className="text-sm text-muted-foreground">@{o.handle}</p>
        </div>
        {fresh ? (
          <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
            New post · {timeAgo(m.post!.postedAt)}
          </span>
        ) : m.post ? (
          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-primary">
            <Check className="size-3.5" /> You replied
          </span>
        ) : (
          <span className="shrink-0 text-xs text-muted-foreground">No new post today</span>
        )}
      </div>

      {fresh && m.post && (
        <div className="mt-4 space-y-3">
          <p className="line-clamp-4 border-l-2 border-primary/40 pl-3 text-sm whitespace-pre-line">{m.post.text}</p>
          <Button
            asChild
            className="bg-brand h-11 w-full rounded-xl text-white shadow-md shadow-primary/20 hover:opacity-95"
          >
            <a href={m.post.url} target="_blank" rel="noreferrer">
              <MessageSquareReply /> Reply on X <ExternalLink className="size-3.5 opacity-70" />
            </a>
          </Button>
          {canScore ? (
            <ReplyLinkForm />
          ) : (
            <p className="text-xs text-muted-foreground">Your replies count for points once your seat is approved.</p>
          )}
        </div>
      )}

      {!m.post && (
        <a
          href={`https://x.com/${o.handle}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Bell className="size-3.5" /> Tip: tap the bell on @{o.handle}&apos;s X profile to get their posts on your phone
        </a>
      )}
    </div>
  );
}
