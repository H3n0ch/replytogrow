import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/page-shell";
import { SwipeDeck } from "@/components/swipe/deck";
import { ConfirmingPayment } from "@/components/swipe/confirming-payment";
import { hasAccess, requireMember } from "@/lib/member";
import { getNetworkCount, getSwipeDeck } from "@/lib/network";

export const metadata = { title: "Swipe | Reply to Grow on X" };

export default function SwipePage({ searchParams }: PageProps<"/swipe">) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <Suspense fallback={<PageSkeleton />}>
        <Swipe searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Swipe({ searchParams }: { searchParams: PageProps<"/swipe">["searchParams"] }) {
  const [m, sp] = await Promise.all([requireMember(), searchParams]);

  if (!hasAccess(m)) {
    // Just back from checkout: the webhook may need a few seconds. Everyone else goes to the pay step.
    if (sp.paid === "1" && m.status === "pending") return <ConfirmingPayment />;
    redirect("/onboarding/pay");
  }
  // Members from before niches were required pick them once.
  if (!m.niches?.length) redirect("/onboarding/niche");

  const [items, matches] = await Promise.all([getSwipeDeck(m.id), getNetworkCount(m.id)]);
  return (
    <>
      <h1 className="text-center text-3xl font-semibold tracking-tight">Find your people</h1>
      <p className="mt-1 mb-8 text-center text-muted-foreground">
        Pick founders to match with. Nothing happens on X. When you both pick each other, they join your network.
      </p>
      <SwipeDeck items={items} initialMatches={matches} />
    </>
  );
}
