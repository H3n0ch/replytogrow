"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Horizontal, swipeable feed. Native scroll-snap does the swiping (touch, trackpad, keyboard);
 * the buttons and dots just scroll the track. Slides keep their own height so tall posts don't stretch short ones.
 *
 * Each post is rendered once. (An earlier version looped by rendering every post three times and jumping
 * between the copies, which loaded each X embed three times and made the page jitter.)
 */
export function FeedCarousel({ title, children }: { title: string; children: ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;

  const track = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState(0); // index of the slide mostly in view

  const goTo = useCallback((i: number) => {
    const el = track.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    if (el && slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
  }, []);

  // Track which slide is mostly in view.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setPos(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root: el, threshold: 0.6 },
    );
    for (const child of Array.from(el.children)) io.observe(child);
    return () => io.disconnect();
  }, [count]);

  const step = (d: 1 | -1) => goTo(Math.min(Math.max(pos + d, 0), count - 1));

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      step(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      step(-1);
    }
  }

  return (
    <section aria-roledescription="carousel" aria-label={title} className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="font-mono text-xs text-muted-foreground" aria-live="polite">
            {pos + 1} / {count}
          </p>
        </div>
        {count > 1 && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full bg-card"
              onClick={() => step(-1)}
              disabled={pos === 0}
              aria-label="Previous post"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full bg-card"
              onClick={() => step(1)}
              disabled={pos === count - 1}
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
        className="mx-[calc(50%-50vw)] flex snap-x snap-mandatory items-start gap-4 overflow-x-auto overscroll-x-contain px-[calc((100vw-var(--slide))/2)] pb-2 outline-none scrollbar-none focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <li
            key={i}
            data-index={i}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            className={cn("w-(--slide) shrink-0 snap-center transition-opacity duration-300", i !== pos && "opacity-60")}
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
              aria-current={i === pos}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === pos ? "bg-brand w-6" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60",
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
