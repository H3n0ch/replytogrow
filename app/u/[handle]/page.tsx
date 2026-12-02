import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MemberCard } from "@/components/member-card";
import { PageSkeleton } from "@/components/page-shell";
import { getPublicCard } from "@/lib/cards";

export async function generateMetadata({ params }: PageProps<"/u/[handle]">) {
  const { handle } = await params;
  return {
    title: `@${handle} on Reply to Grow on X`,
    description: `See what @${handle} is building. Real founders who show up for your posts.`,
  };
}

export default function PublicCardPage({ params }: PageProps<"/u/[handle]">) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12">
      <Suspense fallback={<PageSkeleton />}>
        <PublicCard params={params} />
      </Suspense>
    </div>
  );
}

async function PublicCard({ params }: { params: PageProps<"/u/[handle]">["params"] }) {
  const { handle } = await params;
  const card = await getPublicCard(handle);
  if (!card) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-lg font-medium">No card for @{handle} yet</p>
        <p className="text-muted-foreground">Maybe they have not joined. You can.</p>
        <Button asChild>
          <a href="/api/auth/x/start">Join Reply to Grow on X</a>
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <MemberCard m={card} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild className="h-11 flex-1">
          <a href={`https://x.com/${card.handle}`} target="_blank" rel="noreferrer">
            Open @{card.handle} on X
          </a>
        </Button>
        <Button asChild variant="outline" className="h-11 flex-1">
          <Link href="/">
            Join Reply to Grow on X <ArrowRight />
          </Link>
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Real founders who show up for your posts. No bots, no follow trains.
      </p>
    </div>
  );
}
