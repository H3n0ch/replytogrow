import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { UserChip } from "@/components/user-chip";
import { Logo } from "@/components/logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          Reply to Grow
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-muted-foreground md:flex">
          <Link href="/founders" className="hover:text-foreground">Founders</Link>
          <Link href="/matches" className="hover:text-foreground">Matches</Link>
          <Link href="/my-posts" className="hover:text-foreground">My posts</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Suspense fallback={<SignedOut />}>
            <UserChip fallback={<SignedOut />} />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

function SignedOut() {
  return (
    <>
      <Button asChild variant="ghost" size="sm">
        <a href="/api/auth/x/start">Sign in</a>
      </Button>
      <Button asChild size="sm">
        <a href="/api/auth/x/start">Join now</a>
      </Button>
    </>
  );
}
