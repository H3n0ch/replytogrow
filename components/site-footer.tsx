import Link from "next/link";
import { Logo } from "@/components/logo";
import { HOST_HANDLE } from "@/lib/pricing";

const LOGO_LAYERS = 16;

export function SiteFooter() {
  return (
    <footer className="relative isolate overflow-hidden border-t border-border/60 pb-32 sm:pb-44">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-semibold">
            <Logo /> Reply to Grow on X
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">
            Real founders who show up for your posts. Read only. Nothing automated.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          <p className="font-medium">Product</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link href="/#how" className="hover:text-foreground">How it works</Link></li>
            <li><Link href="/#pricing" className="hover:text-foreground">Pricing</Link></li>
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
      <p className="relative pb-8 text-center text-xs text-muted-foreground">© 2026 Reply to Grow on X. Not affiliated with X Corp.</p>
      {/* Oversized brand mark behind the footer content, cropped by the footer and faded at its top and bottom edges. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden opacity-20 select-none mask-[linear-gradient(to_bottom,transparent,black_15%,black_85%,transparent)]"
      >
        {/* Stacked copies pushed back along Z give the flat mark real thickness as it turns. */}
        <div className="footer-logo-scene w-[min(90%,36rem)] shrink-0">
          <div className="footer-logo-3d relative aspect-40/24">
            {Array.from({ length: LOGO_LAYERS }, (_, i) => (
              <div
                key={i}
                className="absolute inset-0"
                style={{
                  transform: `translateZ(calc(${-i} * var(--footer-logo-step)))`,
                  filter: i === 0 || i === LOGO_LAYERS - 1 ? undefined : "brightness(0.45)",
                }}
              >
                <Logo className="h-full w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
