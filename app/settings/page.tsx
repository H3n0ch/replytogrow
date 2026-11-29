import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { PageShell, PageSkeleton } from "@/components/page-shell";
import { requireMember } from "@/lib/member";

export default function SettingsPage() {
  return (
    <PageShell title="Settings">
      <Suspense fallback={<PageSkeleton />}>
        <Settings />
      </Suspense>
    </PageShell>
  );
}

async function Settings() {
  const m = await requireMember();
  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-[8rem_1fr] gap-y-2 text-sm">
        <dt className="text-muted-foreground">Handle</dt><dd>@{m.handle}</dd>
        <dt className="text-muted-foreground">Status</dt><dd>{m.status}</dd>
        <dt className="text-muted-foreground">Access</dt><dd>{m.paid ? "Lifetime" : "Not joined yet"}</dd>
        <dt className="text-muted-foreground">Niches</dt>
        <dd>
          {m.niches?.length ? m.niches.join(", ") : "None yet"} ·{" "}
          <a href="/onboarding/niche" className="underline-offset-4 hover:underline">Change</a>
        </dd>
        <dt className="text-muted-foreground">Profile</dt>
        <dd className="text-muted-foreground">Name, photo and bio come from X and update when you sign in.</dd>
      </dl>
      <form action="/api/auth/logout" method="post">
        <Button variant="outline" type="submit">Log out</Button>
      </form>
    </div>
  );
}
