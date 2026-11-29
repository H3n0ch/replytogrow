import { Globe } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { LOOKING_FOR, STAGES } from "@/lib/profile";
import { cn } from "@/lib/utils";

export type MemberCardData = {
  handle: string;
  avatarUrl: string | null;
  displayName: string | null;
  oneLiner: string | null;
  website: string | null;
  stage: string | null;
  bio: string | null;
  niches: string[];
  lookingFor: string[];
  followers?: number | null;
  /** Niches shared with the viewer, shown as "You both post about ..." */
  sharedNiches?: string[];
};

/**
 * The card other members see. Used in the onboarding preview and later in the queue.
 * `spotlight` centres everything around a large photo, for the "you're live" moment.
 */
export function MemberCard({ m, spotlight = false }: { m: MemberCardData; spotlight?: boolean }) {
  const stage = STAGES.find((s) => s.value === m.stage);
  const site = m.website?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-card shadow-xl shadow-black/40">
      {/* Cover image: the member's avatar, blurred and tinted with the brand gradient */}
      <div className={cn("bg-brand relative overflow-hidden", spotlight ? "h-36" : "h-24")}>
        {m.avatarUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={m.avatarUrl}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full scale-150 object-cover opacity-60 blur-2xl saturate-150"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/40 via-transparent to-highlight/40" />
      </div>
      <div className={cn("space-y-4 p-5", spotlight ? "-mt-20 text-center sm:px-8 sm:pb-8" : "-mt-10")}>
        <div className={cn("flex gap-3", spotlight ? "flex-col items-center" : "items-end justify-between")}>
          <Avatar
            className={cn(
              "border-card shadow-md",
              spotlight ? "size-36 border-[6px] shadow-xl shadow-primary/25" : "size-20 border-4",
            )}
          >
            {m.avatarUrl && <AvatarImage src={m.avatarUrl} alt="" />}
            <AvatarFallback className={spotlight ? "text-4xl" : undefined}>{m.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          {stage && (
            <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
              {stage.label}
            </span>
          )}
        </div>
        <div>
          <p className={cn("font-semibold leading-tight", spotlight ? "text-2xl" : "text-lg")}>{m.displayName || `@${m.handle}`}</p>
          <p className="text-sm text-muted-foreground">
            @{m.handle}
            {typeof m.followers === "number" && <> · {m.followers.toLocaleString("en-US")} followers</>}
          </p>
        </div>
        <p className={m.oneLiner ? "font-medium" : "text-muted-foreground italic"}>
          {m.oneLiner || "What you're building goes here."}
        </p>
        {m.bio && <p className="text-sm text-muted-foreground">{m.bio}</p>}
        {m.sharedNiches && m.sharedNiches.length > 0 && (
          <p className="text-sm text-primary">You both post about {m.sharedNiches.slice(0, 2).join(" and ")}</p>
        )}
        {site && (
          <p className={cn("flex items-center gap-1.5 text-sm text-muted-foreground", spotlight && "justify-center")}>
            <Globe className="size-3.5" /> {site}
          </p>
        )}
        {m.niches.length > 0 && (
          <div className={cn("flex flex-wrap gap-1.5", spotlight && "justify-center")}>
            {m.niches.map((n) => (
              <span key={n} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground">
                {n}
              </span>
            ))}
          </div>
        )}
        {m.lookingFor.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Looking for{" "}
            {m.lookingFor
              .map((v) => LOOKING_FOR.find((l) => l.value === v)?.label.toLowerCase())
              .filter(Boolean)
              .join(", ")}
          </p>
        )}
      </div>
    </div>
  );
}
