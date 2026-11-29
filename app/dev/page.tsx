import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageShell, PageSkeleton } from "@/components/page-shell";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";

/** Development only: pick any member and walk through the app as them. 404 in production. */
export default function DevPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <PageShell
      title="Log in as"
      description="Development only. Seed test founders with: node scripts/test-members.mjs seed (remove: clean)."
    >
      <Suspense fallback={<PageSkeleton />}>
        <Members />
      </Suspense>
    </PageShell>
  );
}

async function Members() {
  await connection();
  const [session, { data }] = await Promise.all([
    getSession(),
    db()
      .from("members")
      .select("id, x_user_id, handle, display_name, name, avatar_url, status, paid, niches")
      .order("created_at", { ascending: true }),
  ]);
  const members = data ?? [];
  const real = members.filter((m) => !m.x_user_id.startsWith("test_"));
  const test = members.filter((m) => m.x_user_id.startsWith("test_"));

  const row = (m: (typeof members)[number]) => (
    <li key={m.id}>
      <a
        href={`/api/dev/login?handle=${encodeURIComponent(m.handle)}`}
        className="card-soft flex items-center gap-3 rounded-xl p-3"
      >
        <Avatar className="size-9">
          {m.avatar_url && <AvatarImage src={m.avatar_url} alt="" />}
          <AvatarFallback>{m.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{m.display_name ?? m.name ?? `@${m.handle}`}</span>
          <span className="block text-xs text-muted-foreground">
            @{m.handle} · {m.status} · {m.paid ? "paid" : "not paid"}
            {!m.niches?.length && " · no niche yet"}
          </span>
        </span>
        {session?.memberId === m.id && (
          <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">you now</span>
        )}
      </a>
    </li>
  );

  return (
    <div className="space-y-8">
      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Real accounts ({real.length})</h2>
        <ul className="grid gap-2 sm:grid-cols-2">{real.map(row)}</ul>
      </section>
      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Test accounts ({test.length})</h2>
        {test.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">{test.map(row)}</ul>
        ) : (
          <p className="text-sm text-muted-foreground">None yet. Run: node scripts/test-members.mjs seed</p>
        )}
      </section>
    </div>
  );
}
