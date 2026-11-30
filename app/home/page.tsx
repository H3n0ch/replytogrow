import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExternalLink, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageSkeleton } from "@/components/page-shell";
import { ShareCard } from "@/components/home/share-card";
import { TweetEmbed } from "@/components/home/tweet-embed";
import { FeedCarousel } from "@/components/home/feed-carousel";
import { requirePaidMember } from "@/lib/member";
import { getFeed, getNetworkCount, type FeedItem } from "@/lib/network";
import { timeAgo } from "@/lib/time";

export const metadata = { title: "Home | Reply to Grow" };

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
  const [feed, network] = await Promise.all([getFeed(m.id), getNetworkCount(m.id)]);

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
        <ShareCard handle={m.handle} />
        {network === 0 && (
          <p className="text-sm text-muted-foreground">
            Posts you share show up in your matches&apos; feed.{" "}
            <Link href="/swipe" className="text-primary underline-offset-4 hover:underline">
              Find founders in Swipe first.
            </Link>
          </p>
        )}
      </div>

      {feed.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
          Your network hasn&apos;t posted yet. Share yours first.
        </p>
      ) : (
        <FeedCarousel title="Latest from your network">
          {feed.map((item) => (
            <FeedCard key={item.share_id} item={item} />
          ))}
        </FeedCarousel>
      )}
    </div>
  );
}

function FeedCard({ item }: { item: FeedItem }) {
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
        {!item.from_network && (
          <span className="shrink-0 rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
            From your niche
          </span>
        )}
      </div>
      {item.note && <p className="text-sm whitespace-pre-line">{item.note}</p>}
      <TweetEmbed url={item.post_url} />
      <Button asChild variant="outline" size="sm" className="rounded-lg">
        <a href={item.post_url} target="_blank" rel="noreferrer">
          View on X <ExternalLink />
        </a>
      </Button>
    </article>
  );
}
