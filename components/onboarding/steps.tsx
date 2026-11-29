import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "niche", label: "Niche" },
  { id: "pay", label: "Join" },
  { id: "swipe", label: "Swipe" },
] as const;

export function OnboardingSteps({ current }: { current: (typeof STEPS)[number]["id"] }) {
  const idx = STEPS.findIndex((s) => s.id === current);
  return (
    <ol className="flex items-center gap-2 text-sm">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full border text-xs",
              i < idx && "border-primary bg-primary text-primary-foreground",
              i === idx && "bg-brand border-transparent text-white shadow-md shadow-primary/25",
              i > idx && "border-border text-muted-foreground",
            )}
          >
            {i < idx ? <Check className="size-3.5" /> : i + 1}
          </span>
          <span className={i === idx ? "text-foreground" : "text-muted-foreground"}>{s.label}</span>
          {i < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-border" />}
        </li>
      ))}
    </ol>
  );
}

export function SignedInAs({ handle }: { handle: string }) {
  return (
    <div className="text-sm text-muted-foreground">
      Signed in as @{handle} ·{" "}
      <form action="/api/auth/logout" method="post" className="inline">
        <button className="underline-offset-4 hover:text-foreground hover:underline">Not you? Sign out</button>
      </form>
    </div>
  );
}
