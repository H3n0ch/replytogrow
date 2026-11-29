import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, Flame, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageShell, PageSkeleton } from "@/components/page-shell";
import { ReplyLinkForm } from "@/components/discover/deck";
import { requireActiveMember } from "@/lib/member";
import { getQueue } from "@/lib/queue";
import { timeAgo } from "@/lib/time";

export default function QueuePage() {
  return (
    <PageShell
      title="Your queue"
      description="Reply on X, then paste the link to your reply. Fresh posts first: early replies help the most."
    >
      <Suspense fallback={<PageSkeleton />}>
        <Queue />
      </Suspense>
    </PageShell>
  );
}

async function Queue() {
  const me = await requireActiveMember();
  const items = await getQueue({ id: me.id, niches: me.niches ?? [] });

  if (items.length === 0) {
    return (
      <div className="space-y-3 rounded-2xl border border-dashed border-border p-8 text-center">
        <p className="font-medium">Your queue is empty</p>
        <p className="text-sm text-muted-foreground">
          You replied to everything, or nobody posted in the last 24 hours. Add your own post so others can reply to you.
        </p>
        <Button asChild variant="outline">
          <Link href="/my-posts">Add my post</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {items.map((it) => (
        <li
          key={it.postId}
          className={`space-y-3 rounded-2xl border p-5 ${it.isDailyThread ? "border-primary/50 bg-primary/5" : "border-border/60 bg-card/60"}`}
        >
          <div className="flex items-center gap-3">
            <Avatar className="size-9">
              {it.owner.avatarUrl && <AvatarImage src={it.owner.avatarUrl} alt="" />}
              <AvatarFallback>{it.owner.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{it.owner.displayName || `@${it.owner.handle}`}</p>
              <p className="text-xs text-muted-foreground">
                <Link href={`/u/${it.owner.handle}`} className="hover:text-foreground">@{it.owner.handle}</Link> ·{" "}
                {timeAgo(it.postedAt)}
              </p>
            </div>
            {it.isDailyThread ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs text-primary-foreground">
                <Star className="size-3" /> Daily thread · 2x points
              </span>
            ) : it.isFresh ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs text-primary">
                <Flame className="size-3" /> Fresh
              </span>
            ) : null}
          </div>
          {it.owner.sharedNiches.length > 0 && (
            <p className="text-xs text-primary">You both post about {it.owner.sharedNiches.slice(0, 2).join(" and ")}</p>
          )}
          <p className="line-clamp-6 text-sm whitespace-pre-line">{it.text}</p>
          <Button asChild variant="outline" size="sm">
            <a href={it.url} target="_blank" rel="noreferrer">
              Open on X and reply <ExternalLink />
            </a>
          </Button>
          <ReplyLinkForm />
        </li>
      ))}
    </ul>
  );
}
