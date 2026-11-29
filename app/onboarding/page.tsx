import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageSkeleton } from "@/components/page-shell";
import { homePath, requireMember } from "@/lib/member";

/** Sends a signed-in member to the step they still have to do: niche, pay, or straight into the app. */
export default function OnboardingPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <Suspense fallback={<PageSkeleton />}>
        <Route />
      </Suspense>
    </div>
  );
}

async function Route(): Promise<never> {
  redirect(homePath(await requireMember()));
}
