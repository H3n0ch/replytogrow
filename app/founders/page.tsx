import Link from "next/link";
import { Suspense } from "react";
import { Activity, MessageSquareReply, Repeat2, Sparkles } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/page-shell";
import { LikeButton } from "@/components/founders/like-button";
import { Carousel } from "@/components/founders/carousel";
import { getSession } from "@/lib/session";
import { FOUNDER_SORTS, getFounders, type FounderItem, type FounderSort } from "@/lib/founders";
import { NICHES, STAGES } from "@/lib/profile";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Founders who reply back · Reply to Grow",
  description: "Founders starting on X who post, reply and answer back. Match with them and grow together.",
};

export default function FoundersPage({ searchParams }: PageProps<"/founders">) {
  return (
    <div className="mx-auto w-full max-w-6xl overflow-x-clip px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Founders who reply back</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        X shows more of your posts when people talk to you. These founders post, reply and answer back. Tap Match on
        the ones you want to grow with. When they tap Match too, you&apos;re matched.
      </p>
      <Suspense fallback={<PageSkeleton />}>
        <Directory searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Directory({ searchParams }: { searchParams: PageProps<"/founders">["searchParams"] }) {
  const sp = await searchParams;
  const sort: FounderSort = sp.sort === "replyback" || sp.sort === "new" ? sp.sort : "active";
  const niche = typeof sp.niche === "string" && (NICHES as readonly string[]).includes(sp.niche) ? sp.niche : null;
  let session = null;
  try {
    session = await getSession();
  } catch {
    // no session secret configured
  }
  const founders = await getFounders({ sort, niche, viewerId: session?.memberId ?? null });

  const href = (next: { sort?: FounderSort; niche?: string | null }) => {
    const p = new URLSearchParams();
    const s = next.sort ?? sort;
    const n = next.niche === undefined ? niche : next.niche;
    if (s !== "active") p.set("sort", s);
    if (n) p.set("niche", n);
    const qs = p.toString();
    return qs ? `/founders?${qs}` : "/founders";
  };

  return (
    <div className="mt-8 space-y-6">
      <nav className="flex flex-wrap gap-2">
        {(Object.keys(FOUNDER_SORTS) as FounderSort[]).map((s) => (
          <Link
            key={s}
            href={href({ sort: s })}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium",
              s === sort ? "bg-brand text-white" : "border border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {FOUNDER_SORTS[s]}
          </Link>
        ))}
      </nav>
      <nav className="flex flex-wrap gap-1.5">
        <Link
          href={href({ niche: null })}
          className={cn(
            "rounded-full px-3 py-1 text-xs",
            !niche ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:opacity-80",
          )}
        >
          All topics
        </Link>
        {NICHES.map((n) => (
          <Link
            key={n}
            href={href({ niche: n })}
            className={cn(
              "rounded-full px-3 py-1 text-xs",
              n === niche ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:opacity-80",
            )}
          >
            {n}
          </Link>
        ))}
      </nav>

      {founders.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          No founders here yet{niche ? ` for ${niche}` : ""}.
        </p>
      ) : (
        <Carousel count={founders.length}>
          {founders.map((f) => (
            <FounderCard key={f.memberId} f={f} signedIn={Boolean(session)} />
          ))}
        </Carousel>
      )}
    </div>
  );
}

function FounderCard({ f, signedIn }: { f: FounderItem; signedIn: boolean }) {
  const c = f.card;
  const stage = STAGES.find((s) => s.value === c.stage);
  const postedToday = f.postedToday;
  return (
    <li className="card-soft flex w-[85%] shrink-0 snap-start flex-col rounded-2xl p-5 sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]">
      <div className="flex items-start gap-3">
        <Avatar className="size-14 shrink-0">
          {c.avatarUrl && <AvatarImage src={c.avatarUrl} alt="" />}
          <AvatarFallback>{c.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <Link href={`/u/${c.handle}`} className="block truncate font-semibold hover:underline">
            {c.displayName || `@${c.handle}`}
          </Link>
          <p className="truncate text-sm text-muted-foreground">@{c.handle}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {stage && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{stage.label}</span>
            )}
            {f.isNew && (
              <span className="inline-flex items-center gap-1 rounded-full bg-highlight/15 px-2 py-0.5 text-xs font-medium text-highlight">
                <Sparkles className="size-3" /> New
              </span>
            )}
          </div>
        </div>
      </div>

      {c.oneLiner && <p className="mt-3 line-clamp-2 text-sm">{c.oneLiner}</p>}
      {c.niches.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {c.niches.slice(0, 3).map((n) => (
            <span key={n} className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
              {n}
            </span>
          ))}
          {c.niches.length > 3 && <span className="text-xs text-muted-foreground">+{c.niches.length - 3}</span>}
        </div>
      )}

      {/* Engagement: what X rewards and what makes a good match */}
      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-muted/70 p-3 text-center">
        <Stat icon={MessageSquareReply} value={String(f.repliesThisWeek)} label="replies this week" />
        <Stat icon={Repeat2} value={f.replyBackRate === null ? "–" : `${f.replyBackRate}%`} label="replies back" />
        <Stat
          icon={Activity}
          value={postedToday ? "Today" : f.lastActiveAt ? timeAgo(f.lastActiveAt).replace(" ago", "") : "–"}
          label={postedToday ? "posted" : "last active"}
        />
      </dl>

      <div className="mt-auto flex gap-2 pt-5">
        {signedIn ? (
          <LikeButton
            memberId={f.memberId}
            handle={c.handle}
            initial={f.matched ? "matched" : f.liked ? "liked" : "none"}
          />
        ) : (
          <Button asChild className="bg-brand h-10 flex-1 rounded-xl text-white hover:opacity-95">
            <a href="/api/auth/x/start">Join to match</a>
          </Button>
        )}
        <Button asChild variant="outline" className="h-10 rounded-xl">
          <Link href={`/u/${c.handle}`}>Profile</Link>
        </Button>
      </div>
    </li>
  );
}

function Stat({ icon: Icon, value, label }: { icon: typeof Activity; value: string; label: string }) {
  return (
    <div>
      <dt className="sr-only">{label}</dt>
      <dd className="flex items-center justify-center gap-1 text-sm font-semibold">
        <Icon className="size-3.5 text-primary" /> {value}
      </dd>
      <dd className="text-[11px] leading-tight text-muted-foreground">{label}</dd>
    </div>
  );
}
