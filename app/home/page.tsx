import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExternalLink, MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageSkeleton } from "@/components/page-shell";
import { ShareCard } from "@/components/home/share-card";
import { TweetEmbed } from "@/components/home/tweet-embed";
import { FeedCarousel } from "@/components/home/feed-carousel";
import { CheckReplies } from "@/components/home/check-replies";
import { requirePaidMember } from "@/lib/member";
import { getMyLatestPost, getNetworkCount, getQueue, type MyPost, type QueueItem } from "@/lib/network";
import { timeAgo } from "@/lib/time";

export const metadata = { title: "Home | Reply to Grow on X" };

export default function HomePage() {
  return (
    // overflow-x-clip trims the full-bleed carousel to the visible page (100vw includes the scrollbar).
    <div className="w-full overflow-x-clip">
      <div className="mx-auto w-full max-w-2xl px-4 py-10">
        <Suspense fallback={<PageSkeleton />}>
          <Home />
        </Suspense>
      </div>
    </div>
  );
}

async function Home() {
  const m = await requirePaidMember();
  if (!m.niches?.length) redirect("/onboarding/niche");
  const [queue, network, myPost] = await Promise.all([
    getQueue(m.id),
    getNetworkCount(m.id),
    getMyLatestPost(m.id),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          <Link href="/network" className="underline-offset-4 hover:underline">
            Your network: {network} {network === 1 ? "founder" : "founders"}
          </Link>
        </h1>
        <Button asChild variant="outline" className="h-9 rounded-xl bg-card px-4">
          <Link href="/swipe">
            <Search /> Find more
          </Link>
        </Button>
      </div>

      <div className="space-y-3">
        {/* Side by side on wider screens, stacked on phones. */}
        <div className={myPost ? "grid items-start gap-3 md:grid-cols-2" : undefined}>
          <ShareCard
            handle={m.handle}
            credits={m.credits ?? 0}
            progress={m.reply_progress ?? 0}
            unlimited={m.is_host}
          />
          {myPost && <MyPostCard post={myPost} network={network} />}
        </div>
        {network === 0 && (
          <p className="text-sm text-muted-foreground">
            Posts you share go to the reply queue. Matches and founders in your niche see them first.{" "}
            <Link href="/swipe" className="text-primary underline-offset-4 hover:underline">
              Find founders in Swipe first.
            </Link>
          </p>
        )}
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-semibold">Reply to earn your next post</h2>
          <p className="text-sm text-muted-foreground">
            Reply on X to 2 posts below (at least 10 words each), then check. Posts with the fewest replies come
            first.
          </p>
        </div>
        <CheckReplies />
        {queue.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
            No posts waiting for replies right now. Share yours first.
          </p>
        ) : (
          <FeedCarousel title="Waiting for replies">
            {queue.map((item) => (
              <FeedCard key={item.share_id} item={item} />
            ))}
          </FeedCarousel>
        )}
      </div>
    </div>
  );
}

function MyPostCard({ post, network }: { post: MyPost; network: number }) {
  return (
    <article className="space-y-3 rounded-2xl border border-primary/30 bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          {post.live && <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden />}
          {post.live ? "Your post is live in the reply queue" : "Your last post (out of the queue)"}
        </p>
        <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
          {post.reply_count} {post.reply_count === 1 ? "reply" : "replies"}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Shared {timeAgo(post.created_at)}
        {post.live &&
          (network > 0
            ? ` · your ${network} ${network === 1 ? "match sees" : "matches see"} it first`
            : " · founders in your niche see it")}
      </p>
      {post.note && <p className="text-sm whitespace-pre-line">{post.note}</p>}
      <TweetEmbed url={post.url} />
    </article>
  );
}

function FeedCard({ item }: { item: QueueItem }) {
  return (
    <article className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <Avatar className="size-10">
          {item.avatar_url && <AvatarImage src={item.avatar_url} alt="" />}
          <AvatarFallback>{item.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{item.name || `@${item.handle}`}</p>
          <p className="truncate text-xs text-muted-foreground">
            @{item.handle} · {timeAgo(item.created_at)}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
          {item.reply_count} {item.reply_count === 1 ? "reply" : "replies"}
        </span>
      </div>
      {item.note && <p className="text-sm whitespace-pre-line">{item.note}</p>}
      <TweetEmbed url={item.post_url} />
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" className="bg-brand rounded-lg text-white hover:opacity-95">
          {/* Opens X's reply box for this post directly. */}
          <a href={`https://x.com/intent/tweet?in_reply_to=${item.x_post_id}`} target="_blank" rel="noreferrer">
            <MessageCircle /> Reply on X
          </a>
        </Button>
        <Button asChild variant="outline" size="sm" className="rounded-lg">
          <a href={item.post_url} target="_blank" rel="noreferrer">
            View on X <ExternalLink />
          </a>
        </Button>
      </div>
    </article>
  );
}
