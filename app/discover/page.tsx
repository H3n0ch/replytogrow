import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/page-shell";
import { DiscoverDeck } from "@/components/discover/deck";
import { requireMember } from "@/lib/member";
import { getDiscoverDeck, getGuideCard } from "@/lib/cards";

export default function DiscoverPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-center text-3xl font-semibold tracking-tight">Discover</h1>
      <p className="mt-1 text-center text-muted-foreground">One founder at a time. Tap Match or Skip. When you both tap Match, you&apos;re matched.</p>
      <div className="mt-8">
        <Suspense fallback={<PageSkeleton />}>
          <Deck />
        </Suspense>
      </div>
    </div>
  );
}

async function Deck() {
  const me = await requireMember();
  if (!me.onboarded_at) redirect("/onboarding");
  const [items, guide] = await Promise.all([getDiscoverDeck({ id: me.id, niches: me.niches ?? [] }), getGuideCard(me)]);
  return <DiscoverDeck items={items} guide={guide} />;
}
