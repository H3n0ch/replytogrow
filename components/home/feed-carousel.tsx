"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Horizontal, swipeable feed. Native scroll-snap does the swiping (touch, trackpad, keyboard);
 * the buttons and dots just scroll the track. Slides keep their own height so tall posts don't stretch short ones.
 */
export function FeedCarousel({ title, children }: { title: string; children: ReactNode }) {
  const slides = Children.toArray(children);
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const count = slides.length;

  const goTo = useCallback((i: number) => {
    const el = track.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
  }, []);

  // Track which slide is mostly in view.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root: el, threshold: 0.6 },
    );
    for (const child of Array.from(el.children)) io.observe(child);
    return () => io.disconnect();
  }, [count]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goTo(Math.min(active + 1, count - 1));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goTo(Math.max(active - 1, 0));
    }
  }

  return (
    <section aria-roledescription="carousel" aria-label={title} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="font-mono text-xs text-muted-foreground" aria-live="polite">
            {active + 1} / {count}
          </p>
        </div>
        {count > 1 && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full bg-card"
              onClick={() => goTo(active - 1)}
              disabled={active === 0}
              aria-label="Previous post"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full bg-card"
              onClick={() => goTo(active + 1)}
              disabled={active === count - 1}
              aria-label="Next post"
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>

      <ul
        ref={track}
        tabIndex={0}
        onKeyDown={onKeyDown}
        // Break out of the page column to the full viewport so neighbouring posts flow off the screen edge.
        // Side padding lets the first and last post sit centred in line with the column.
        style={{ "--slide": "min(40rem, calc(100vw - 4rem))" } as React.CSSProperties}
        className="mx-[calc(50%-50vw)] flex snap-x snap-mandatory items-start gap-4 overflow-x-auto scroll-smooth px-[calc((100vw-var(--slide))/2)] pb-2 outline-none scrollbar-none focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <li
            key={i}
            data-index={i}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            className={cn(
              "w-(--slide) shrink-0 snap-center transition-[opacity,scale] duration-300",
              i !== active && "scale-[0.97] opacity-60",
            )}
          >
            {slide}
          </li>
        ))}
      </ul>

      {count > 1 && (
        <div className="flex justify-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to post ${i + 1}`}
              aria-current={i === active}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === active ? "bg-brand w-6" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60",
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
