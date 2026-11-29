import { Suspense } from "react";
import { PageShell } from "@/components/page-shell";
import { LeaderboardPreview, LeaderboardPreviewFallback } from "@/components/landing/live";

export default function LeaderboardPage() {
  return (
    <PageShell title="Leaderboard" description="Points this week. Resets every Monday at 00:00 UTC.">
      <Suspense fallback={<LeaderboardPreviewFallback />}>
        <LeaderboardPreview />
      </Suspense>
    </PageShell>
  );
}
