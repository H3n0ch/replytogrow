import Link from "next/link";
import { Suspense } from "react";
import { Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageSkeleton } from "@/components/page-shell";
import { approveMember, setMemberStatus, togglePostHidden } from "@/app/admin/actions";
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
  niches: string[] | null;
  status: string;
  plan: string | null;
  paid: boolean;
  followers_count: number | null;
  is_host: boolean;
  created_at: string;
};

async function Admin() {
  await requireHost();
  const since = hoursAgoIso(7 * 24);

  const [tier, { data: members }, { data: posts }] = await Promise.all([
    getCurrentTier(),
    db()
      .from("members")
      .select("id, handle, avatar_url, niches, status, plan, paid, followers_count, is_host, created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    db()
      .from("posts")
      .select("id, url, note, hidden, created_at, members(handle)")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const all = (members ?? []) as MemberRow[];
  const waiting = all.filter((m) => !m.paid && m.status === "pending" && (m.niches?.length ?? 0) > 0);

  return (
    <div className="space-y-14">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Members with access" value={all.filter((m) => m.paid && m.status === "active").length} />
        <Stat label="Price now" value={tier.left === null ? `$${tier.price}` : `$${tier.price} · ${tier.left} left`} />
        <Stat label="At the pay step" value={waiting.length} />
        <Stat label="Posts shared (7 days)" value={(posts ?? []).length} />
      </div>

      {/* Members at the pay step */}
      <Section title="At the pay step" hint="They picked a niche but have not paid. Approving gives them free access.">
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
                      <Check /> Give free access
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {/* Shared posts */}
      <Section title="Shared posts (7 days)" hint="Hide anything spammy, off topic, or asking for engagement in return.">
        {(posts ?? []).length === 0 ? (
          <Empty text="No posts shared in the last 7 days." />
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
                  <span className="line-clamp-1 flex-1 text-muted-foreground">{p.note ?? "No note"}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(p.created_at)}</span>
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
                <th className="py-2 pr-3 font-normal">Paid</th>
                <th className="py-2 pr-3 font-normal">Plan</th>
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
                  <td className="py-2 pr-3">{m.paid ? "yes" : "no"}</td>
                  <td className="py-2 pr-3">{m.plan ?? "none"}</td>
                  <td className="py-2 pr-3 text-muted-foreground">{timeAgo(m.created_at)}</td>
                  <td className="py-2">
                    {!m.is_host && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!m.paid && (
                          <form action={approveMember.bind(null, m.id)}>
                            <Button size="xs" variant="outline" type="submit">Give free access</Button>
                          </form>
                        )}
                        {m.paid && m.status !== "active" && (
                          <form action={setMemberStatus.bind(null, m.id, "active")}>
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
                            <Button size="xs" variant="ghost" type="submit">Remove</Button>
                          </form>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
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

function MemberChip({ m }: { m: Pick<MemberRow, "handle" | "avatar_url" | "niches"> }) {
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
        {m.niches && m.niches.length > 0 && (
          <span className="block truncate text-xs text-muted-foreground">{m.niches.join(", ")}</span>
        )}
      </span>
    </span>
  );
}
