import Link from "next/link";
import { Logo } from "@/components/logo";
import { HOST_HANDLE } from "@/lib/pricing";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-semibold">
            <Logo /> Reply to Grow
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">
            Founders replying to founders. Real replies, written by people, verified by the app.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-medium">Product</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link href="/leaderboard" className="hover:text-foreground">Leaderboard</Link></li>
            <li><Link href="/#faq" className="hover:text-foreground">FAQ</Link></li>
          </ul>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-medium">Legal</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link href="/terms" className="hover:text-foreground">Terms</Link></li>
            <li><Link href="/privacy" className="hover:text-foreground">Privacy</Link></li>
            <li>
              <a href={`https://x.com/${HOST_HANDLE}`} target="_blank" rel="noreferrer" className="hover:text-foreground">
                @{HOST_HANDLE} on X
              </a>
            </li>
          </ul>
        </div>
      </div>
      <p className="pb-8 text-center text-xs text-muted-foreground">© 2026 Reply to Grow. Not affiliated with X Corp.</p>
    </footer>
  );
}
