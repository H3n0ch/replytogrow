import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink, Heart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell, PageSkeleton } from "@/components/page-shell";
import { MatchRow } from "@/components/matches/match-row";
import { CircleRow } from "@/components/matches/circle-row";
import { SharePost } from "@/components/matches/share-post";
import { requireMember } from "@/lib/member";
import { getDailyThread, getMatches, markMatchesSeen, type DailyThread } from "@/lib/matches";
import { ReplyLinkForm } from "@/components/discover/deck";

export default function MatchesPage() {
  return (
    <PageShell
      title="Matches"
      description="Match, follow each other on X, then share your new posts with your circle and reply to theirs."
    >
      <Suspense fallback={<PageSkeleton />}>
        <Matches />
      </Suspense>
    </PageShell>
  );
}

async function Matches() {
  const me = await requireMember();
  const [all, daily] = await Promise.all([getMatches(me.id), getDailyThread(me.id)]);
  const canScore = me.status === "active";
  if (all.some((m) => m.isNew)) await markMatchesSeen(me.id);
  const open = all.filter((m) => m.status === "open");
  const expired = all.filter((m) => m.status === "expired");
  // Circle: fresh posts I haven't replied to first, then replied, then no post.
  const rank = (m: (typeof all)[number]) => (m.post && !m.repliedToLatest ? 0 : m.post ? 1 : 2);
  const circle = all.filter((m) => m.status === "completed").sort((a, b) => rank(a) - rank(b));
  const share = canScore ? <SharePost circleSize={circle.length} /> : null;

  if (all.length === 0) {
    return (
      <div className="space-y-10">
      {share}
      {daily && <DailyThreadCard d={daily} canScore={canScore} />}
      <div className="card-soft flex flex-col items-center gap-3 rounded-2xl p-10 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
          <Heart className="size-6" />
        </span>
        <p className="font-medium">No matches yet</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Like founders in Discover. When someone likes you back, they show up here.
        </p>
        <Button asChild className="bg-brand mt-2 rounded-xl text-white hover:opacity-95">
          <Link href="/discover">Start swiping</Link>
        </Button>
      </div>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {share}
      {daily && <DailyThreadCard d={daily} canScore={canScore} />}
      <Section title="Your circle" count={circle.length}>
        {circle.length > 0 ? (
          circle.map((m) => <CircleRow key={m.id} m={m} canScore={canScore} />)
        ) : (
          <p className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
            Follow each other with a match below and they join your circle. Here you see their new posts and reply.
          </p>
        )}
      </Section>
      {open.length > 0 && (
        <Section title="New matches: follow each other" count={open.length}>
          {open.map((m) => (
            <MatchRow key={m.id} m={m} />
          ))}
        </Section>
      )}
      {expired.length > 0 && (
        <Section title="Expired" count={expired.length}>
          {expired.map((m) => (
            <MatchRow key={m.id} m={m} />
          ))}
        </Section>
      )}
    </div>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {title}
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{count}</span>
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function DailyThreadCard({ d, canScore }: { d: DailyThread; canScore: boolean }) {
  return (
    <section className="rounded-2xl border border-primary/40 bg-primary/5 p-5">
      <p className="flex items-center gap-1.5 text-sm font-medium text-primary">
        <Star className="size-4" /> Daily thread by @{d.host.handle} · 2x points
      </p>
      <p className="mt-2 line-clamp-4 text-sm whitespace-pre-line">{d.text}</p>
      {d.iReplied ? (
        <p className="mt-3 text-sm text-primary">You replied today. See you tomorrow.</p>
      ) : (
        <div className="mt-4 space-y-3">
          <Button asChild className="bg-brand h-11 w-full rounded-xl text-white hover:opacity-95">
            <a href={d.url} target="_blank" rel="noreferrer">
              Reply on X <ExternalLink className="size-3.5 opacity-70" />
            </a>
          </Button>
          {canScore && <ReplyLinkForm />}
        </div>
      )}
    </section>
  );
}
