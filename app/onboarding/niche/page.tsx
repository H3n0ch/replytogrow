import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-shell";
import { NichePicker } from "@/components/onboarding/niche-picker";
import { OnboardingSteps, SignedInAs } from "@/components/onboarding/steps";
import { hasAccess, requireMember } from "@/lib/member";
import { MAX_NICHES, MIN_NICHES } from "@/lib/profile";

export const metadata = { title: "Pick your niche | Reply to Grow on X" };

export default function NichePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense fallback={<PageSkeleton />}>
        <Niche />
      </Suspense>
    </div>
  );
}

async function Niche() {
  const m = await requireMember();
  const member = hasAccess(m);
  return (
    <>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <SignedInAs handle={m.handle} />
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">What do you build?</h1>
          <p className="mt-1 text-muted-foreground">
            Pick {MIN_NICHES} to {MAX_NICHES}. We show you founders in your niche first.
          </p>
        </div>
        {!member && <OnboardingSteps current="niche" />}
      </div>
      <NichePicker initial={m.niches ?? []} isEdit={member} />
    </>
  );
}
