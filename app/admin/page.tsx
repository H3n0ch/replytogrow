import Link from "next/link";
import { Suspense } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageSkeleton } from "@/components/page-shell";
import {
  adjustPoints,
  approveMember,
  approveReply,
  rejectReply,
  setMemberStatus,
  togglePostHidden,
} from "@/app/admin/actions";
import { requireHost } from "@/lib/host";
import { getCurrentTier } from "@/lib/stats";
import { db } from "@/lib/supabase";
import { hoursAgoIso, timeAgo } from "@/lib/time";

export default function AdminPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
      <div className="mt-8">
        <Suspense fallback={<PageSkeleton />}>
          <Admin />
        </Suspense>
      </div>
    </div>
  );
}

type MemberRow = {
  id: string;
  handle: string;
  avatar_url: string | null;
  one_liner: string | null;
  niches: string[] | null;
  status: string;
  plan: string | null;
  points: number;
  followers_count: number | null;
  follow_claimed_at: string | null;
  onboarded_at: string | null;
  is_host: boolean;
  created_at: string;
};

type ReplyRow = {
  id: string;
  url: string;
  text: string | null;
  status: string;
  reject_reason: string | null;
  created_at: string;
  author: { handle: string } | null;
  target: { handle: string } | null;
  posts: { url: string; text: string | null; is_daily_thread: boolean } | null;
};

const REPLY_SELECT =
  "id, url, text, status, reject_reason, created_at, author:members!replies_member_id_fkey(handle), target:members!replies_target_member_id_fkey(handle), posts(url, text, is_daily_thread)";

async function Admin() {
  await requireHost();
  const since = hoursAgoIso(24);

  const [tier, { data: members }, { data: pending }, { data: rejected }, { data: posts }] = await Promise.all([
    getCurrentTier(),
    db()
      .from("members")
      .select(
        "id, handle, avatar_url, one_liner, niches, status, plan, points, followers_count, follow_claimed_at, onboarded_at, is_host, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(500),
    db().from("replies").select(REPLY_SELECT).eq("status", "pending").order("created_at", { ascending: true }).limit(100),
    db().from("replies").select(REPLY_SELECT).eq("status", "rejected").order("created_at", { ascending: false }).limit(50),
    db()
      .from("posts")
      .select("id, url, text, hidden, is_daily_thread, posted_at, members(handle)")
      .gte("posted_at", since)
      .order("posted_at", { ascending: false })
      .limit(100),
  ]);

  const all = (members ?? []) as MemberRow[];
  const waiting = all.filter((m) => m.status === "pending" && m.onboarded_at);
  const pendingReplies = (pending ?? []) as unknown as ReplyRow[];
  const rejectedReplies = (rejected ?? []) as unknown as ReplyRow[];

  return (
    <div className="space-y-14">
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Paid members" value={all.filter((m) => m.plan === "lifetime").length} />
        <Stat label="Price now" value={tier.left === null ? `$${tier.price}` : `$${tier.price} · ${tier.left} left`} />
        <Stat label="Active members" value={all.filter((m) => m.status === "active").length} />
        <Stat label="Waiting for approval" value={waiting.length} />
        <Stat label="Replies to review" value={pendingReplies.length} />
      </div>

      {/* Members waiting */}
      <Section title="Members waiting" hint="They have not paid yet. Approving gives them free access.">
        {waiting.length === 0 ? (
          <Empty text="Nobody is waiting." />
        ) : (
          <ul className="space-y-2">
            {waiting.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-card/60 p-3">
                <MemberChip m={m} />
                <span className="text-xs text-muted-foreground">
                  {m.followers_count?.toLocaleString("en-US") ?? "?"} followers
                </span>
                <div className="ml-auto flex gap-2">
                  <Button asChild size="sm" variant="outline">
                    <a href={`https://x.com/${m.handle}`} target="_blank" rel="noreferrer">
                      Profile <ExternalLink />
                    </a>
                  </Button>
                  <form action={approveMember.bind(null, m.id)}>
                    <Button size="sm" type="submit">
                      <Check /> Approve
                    </Button>
                  </form>
                  <form action={setMemberStatus.bind(null, m.id, "banned")}>
                    <Button size="sm" variant="ghost" type="submit">
                      Decline
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Replies to review */}
      <Section
        title="Replies to review"
        hint="These passed the automatic checks (author, member post, length, 48h, daily cap). Approve if it is a genuine, specific reply."
      >
        {pendingReplies.length === 0 ? (
          <Empty text="No replies waiting." />
        ) : (
          <ul className="space-y-3">
            {pendingReplies.map((r) => (
              <li key={r.id} className="space-y-3 rounded-xl border border-border/60 bg-card/60 p-4">
                <p className="text-xs text-muted-foreground">
                  @{r.author?.handle} replied to @{r.target?.handle} · {timeAgo(r.created_at)}
                  {r.posts?.is_daily_thread && <span className="text-primary"> · daily thread (20 pts)</span>}
                </p>
                {r.posts?.text && (
                  <p className="line-clamp-2 border-l-2 border-border pl-3 text-xs text-muted-foreground">{r.posts.text}</p>
                )}
                <p className="text-sm whitespace-pre-line">{r.text}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <form action={approveReply.bind(null, r.id)}>
                    <Button size="sm" type="submit">
                      <Check /> Approve
                    </Button>
                  </form>
                  <form action={rejectReply.bind(null, r.id)} className="flex gap-2">
                    <Input name="reason" placeholder="Reason (optional)" className="h-7 w-56 text-xs" />
                    <Button size="sm" variant="outline" type="submit">
                      <X /> Reject
                    </Button>
                  </form>
                  <a href={r.url} target="_blank" rel="noreferrer" className="ml-auto text-xs text-primary hover:underline">
                    Open reply on X
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Posts in queue */}
      <Section title="Posts in the queue (24h)" hint="Hide anything spammy or off topic.">
        {(posts ?? []).length === 0 ? (
          <Empty text="No posts in the last 24 hours." />
        ) : (
          <ul className="space-y-2">
            {(posts ?? []).map((p) => {
              const owner = (p.members as unknown as { handle: string } | null)?.handle;
              return (
                <li
                  key={p.id}
                  className={`flex items-center gap-3 rounded-xl border border-border/60 p-3 text-sm ${p.hidden ? "opacity-50" : "bg-card/60"}`}
                >
                  <span className="shrink-0 font-medium">@{owner}</span>
                  <span className="line-clamp-1 flex-1 text-muted-foreground">{p.text}</span>
                  {p.is_daily_thread && <span className="text-xs text-primary">daily</span>}
                  <a href={p.url} target="_blank" rel="noreferrer" className="text-xs text-primary hover:underline">
                    X
                  </a>
                  <form action={togglePostHidden.bind(null, p.id, !p.hidden)}>
                    <Button size="xs" variant="outline" type="submit">
                      {p.hidden ? "Show" : "Hide"}
                    </Button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      {/* All members */}
      <Section title="All members">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-normal">Member</th>
                <th className="py-2 pr-3 font-normal">Status</th>
                <th className="py-2 pr-3 font-normal">Plan</th>
                <th className="py-2 pr-3 font-normal">Points</th>
                <th className="py-2 pr-3 font-normal">Joined</th>
                <th className="py-2 font-normal">Actions</th>
              </tr>
            </thead>
            <tbody>
              {all.map((m) => (
                <tr key={m.id} className="border-t border-border/60 align-middle">
                  <td className="py-2 pr-3">
                    <MemberChip m={m} />
                  </td>
                  <td className="py-2 pr-3">{m.is_host ? "host" : m.status}</td>
                  <td className="py-2 pr-3">{m.plan ?? "none"}</td>
                  <td className="py-2 pr-3 font-mono">{m.points}</td>
                  <td className="py-2 pr-3 text-muted-foreground">{timeAgo(m.created_at)}</td>
                  <td className="py-2">
                    {!m.is_host && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {m.status !== "active" && (
                          <form action={m.plan ? setMemberStatus.bind(null, m.id, "active") : approveMember.bind(null, m.id)}>
                            <Button size="xs" variant="outline" type="submit">Activate</Button>
                          </form>
                        )}
                        {m.status === "active" && (
                          <form action={setMemberStatus.bind(null, m.id, "paused")}>
                            <Button size="xs" variant="outline" type="submit">Pause</Button>
                          </form>
                        )}
                        {m.status !== "banned" && (
                          <form action={setMemberStatus.bind(null, m.id, "banned")}>
                            <Button size="xs" variant="ghost" type="submit">Ban</Button>
                          </form>
                        )}
                        <form action={adjustPoints.bind(null, m.id)} className="flex gap-1">
                          <Input name="points" type="number" placeholder="±pts" className="h-6 w-16 text-xs" />
                          <Button size="xs" variant="ghost" type="submit">Apply</Button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* Rejection log */}
      <Section title="Rejected replies (last 50)" hint="Automatic and manual rejections, with the reason the member saw.">
        {rejectedReplies.length === 0 ? (
          <Empty text="No rejections yet." />
        ) : (
          <ul className="space-y-2 text-sm">
            {rejectedReplies.map((r) => (
              <li key={r.id} className="rounded-xl border border-border/60 bg-card/60 p-3">
                <p className="text-xs text-muted-foreground">
                  @{r.author?.handle ?? "?"} · {timeAgo(r.created_at)} ·{" "}
                  <a href={r.url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    reply
                  </a>
                </p>
                <p className="mt-1 text-destructive">{r.reject_reason}</p>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <p className="text-xs text-muted-foreground">
        Tip: members only appear under &quot;Members waiting&quot; after they finished their card.{" "}
        <Link href="/leaderboard" className="text-primary hover:underline">Leaderboard</Link>
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl">{value}</p>
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">{text}</p>;
}

function MemberChip({ m }: { m: Pick<MemberRow, "handle" | "avatar_url" | "one_liner"> }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar className="size-7">
        {m.avatar_url && <AvatarImage src={m.avatar_url} alt="" />}
        <AvatarFallback>{m.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <Link href={`/u/${m.handle}`} className="block truncate font-medium hover:underline">
          @{m.handle}
        </Link>
        {m.one_liner && <span className="block truncate text-xs text-muted-foreground">{m.one_liner}</span>}
      </span>
    </span>
  );
}
