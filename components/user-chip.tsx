import Link from "next/link";
import type { ReactNode } from "react";
import { Home, Layers, Users } from "lucide-react";
import { getSession } from "@/lib/session";
import { db } from "@/lib/supabase";
import { hasDatabase } from "@/lib/env";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { hasAccess } from "@/lib/member";
import { countUnseenMatches } from "@/lib/network";

const LINKS = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/swipe", label: "Swipe", icon: Layers },
  { href: "/network", label: "Network", icon: Users },
] as const;

/** Red dot with the number of new matches, shown on the Network link until /network is opened. */
function Badge({ n, className }: { n: number; className?: string }) {
  if (n <= 0) return null;
  return (
    <span
      aria-label={`${n} new ${n === 1 ? "match" : "matches"}`}
      className={`grid h-4.5 min-w-4.5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] leading-none font-semibold text-white ${className ?? ""}`}
    >
      {n > 9 ? "9+" : n}
    </span>
  );
}

/**
 * The signed-in part of the header: member links (Home, Swipe, Network), Admin for the host, and the account chip.
 * On phones the member links move to a bar at the bottom of the screen.
 * Reads the session cookie, so it must render inside <Suspense>.
 */
export async function UserChip({ fallback }: { fallback: ReactNode }) {
  let session = null;
  try {
    session = await getSession();
  } catch {
    // SESSION_SECRET not configured yet
  }
  if (!session) return fallback;

  let avatar: string | null = null;
  let isHost = false;
  let member = false;
  let newMatches = 0;
  if (hasDatabase()) {
    const { data } = await db()
      .from("members")
      .select("avatar_url, is_host, status, paid")
      .eq("id", session.memberId)
      .maybeSingle();
    avatar = data?.avatar_url ?? null;
    isHost = Boolean(data?.is_host);
    member = Boolean(data && hasAccess(data));
    if (member) newMatches = await countUnseenMatches(session.memberId);
  }

  return (
    <>
      {member ? (
        <>
          <nav aria-label="Main" className="mr-2 hidden items-center gap-5 text-sm text-muted-foreground md:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="flex items-center gap-1.5 hover:text-foreground">
                {l.label}
                {l.href === "/network" && <Badge n={newMatches} />}
              </Link>
            ))}
          </nav>
          {/* Phones: the same three links as a bar at the bottom. globals.css adds room for it below the page. */}
          <nav
            aria-label="Main"
            data-member-nav
            className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-border/60 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
          >
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="relative flex h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <span className="relative">
                  <l.icon className="size-5" />
                  {l.href === "/network" && <Badge n={newMatches} className="absolute -top-1.5 -right-2.5" />}
                </span>
                {l.label}
              </Link>
            ))}
          </nav>
        </>
      ) : (
        <Link
          href="/onboarding"
          className="bg-brand flex items-center rounded-full px-4 py-1.5 text-sm font-medium text-white shadow-md shadow-primary/25 hover:opacity-95"
        >
          Finish joining
        </Link>
      )}
      {isHost && (
        <Link href="/admin" className="rounded-full px-3 py-1 text-sm text-muted-foreground hover:text-foreground">
          Admin
        </Link>
      )}
      <Link
        href="/settings"
        className="flex items-center gap-2 rounded-full border border-border/60 py-1 pl-1 pr-3 text-sm hover:bg-muted/50"
      >
        <Avatar className="size-6">
          {avatar && <AvatarImage src={avatar} alt="" />}
          <AvatarFallback>{session.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <span className="max-w-28 truncate">@{session.handle}</span>
      </Link>
    </>
  );
}
