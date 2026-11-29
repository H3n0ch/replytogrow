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
        <dt className="text-muted-foreground">Plan</dt><dd>{m.plan ?? "none yet"}</dd>
        <dt className="text-muted-foreground">Points</dt><dd>{m.points}</dd>
        <dt className="text-muted-foreground">Card</dt><dd><a href="/onboarding?step=card" className="underline-offset-4 hover:underline">Edit my card</a></dd>
      </dl>
      <form action="/api/auth/logout" method="post">
        <Button variant="outline" type="submit">Log out</Button>
      </form>
    </div>
  );
}
