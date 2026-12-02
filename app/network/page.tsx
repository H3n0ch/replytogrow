import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ExternalLink, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { requirePaidMember } from "@/lib/member";
import { getNetwork, markMatchesSeen, type NetworkMember } from "@/lib/network";
import { timeAgo } from "@/lib/time";

export const metadata = { title: "Network | Reply to Grow on X" };

const GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

export default function NetworkPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <Suspense
        fallback={
          <div className={GRID}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-muted/40" />
            ))}
          </div>
        }
      >
        <Network />
      </Suspense>
    </div>
  );
}

/** Everyone the member matched with, as tiles. Opening the page clears the "new match" badge in the header. */
async function Network() {
  const m = await requirePaidMember();
  if (!m.niches?.length) redirect("/onboarding/niche");
  const people = await getNetwork(m.id);
  if (people.some((p) => p.isNew)) await markMatchesSeen(m.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Your network: {people.length} {people.length === 1 ? "founder" : "founders"}
          </h1>
          <p className="mt-1 text-muted-foreground">
            Founders you matched with. They see the posts you share, you see theirs.
          </p>
        </div>
        <Button asChild className="bg-brand h-10 rounded-xl px-4 text-white shadow-md shadow-primary/25 hover:opacity-95">
          <Link href="/swipe">
            <Search /> Find more
          </Link>
        </Button>
      </div>

      {people.length === 0 ? (
        <div className="space-y-4 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-muted-foreground">
            No matches yet. Pick founders in Swipe. When they pick you too, they show up here.
          </p>
          <Button asChild variant="outline" className="rounded-xl">
            <Link href="/swipe">Start swiping</Link>
          </Button>
        </div>
      ) : (
        <ul className={GRID}>
          {people.map((p) => (
            <Tile key={p.handle} p={p} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** Same look as the swipe card: blurred photo as cover, avatar on top of it. */
function Tile({ p }: { p: NetworkMember }) {
  return (
    <li className="card-soft flex flex-col overflow-hidden rounded-2xl">
      <div className="bg-brand relative h-20 overflow-hidden">
        {p.avatarUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={p.avatarUrl}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full scale-150 object-cover opacity-60 blur-2xl saturate-150"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/40 via-transparent to-highlight/40" />
        {p.isNew && (
          <span className="absolute top-3 right-3 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-primary shadow">
            New match
          </span>
        )}
      </div>
      <div className="-mt-9 flex flex-1 flex-col gap-3 p-5">
        <Avatar className="size-[4.5rem] border-4 border-card shadow-md">
          {p.avatarUrl && <AvatarImage src={p.avatarUrl} alt="" />}
          <AvatarFallback className="text-xl">{p.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate text-lg leading-tight font-semibold">{p.name || `@${p.handle}`}</p>
          <p className="truncate text-sm text-muted-foreground">@{p.handle}</p>
        </div>
        {p.bio && <p className="line-clamp-3 text-sm text-muted-foreground">{p.bio}</p>}
        {p.niches.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {p.niches.map((n) => (
              <span key={n} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                {n}
              </span>
            ))}
          </div>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-4">
          <span className="text-xs text-muted-foreground">Matched {timeAgo(p.matchedAt)}</span>
          <Button asChild variant="outline" size="sm" className="rounded-lg">
            <a href={`https://x.com/${p.handle}`} target="_blank" rel="noreferrer">
              View on X <ExternalLink />
            </a>
          </Button>
        </div>
      </div>
    </li>
  );
}
