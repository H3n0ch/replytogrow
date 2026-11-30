"use client";

import { Children, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Up to this many posts the feed wraps around endlessly; past it, it is a plain start-to-end carousel. */
const LOOP_MAX = 10;
/** Copies of the slides rendered when looping: the middle one is "home", the outer ones are what you see when wrapping. */
const COPIES = 3;

/**
 * Horizontal, swipeable feed. Native scroll-snap does the swiping (touch, trackpad, keyboard);
 * the buttons and dots just scroll the track. Slides keep their own height so tall posts don't stretch short ones.
 *
 * With a small queue it loops: the slides are rendered three times, and once scrolling settles in an outer copy
 * the track jumps (instantly, by exactly one copy's width) back to the same post in the middle copy.
 */
export function FeedCarousel({ title, children }: { title: string; children: ReactNode }) {
  const slides = Children.toArray(children);
  const count = slides.length;
  const loop = count > 1 && count <= LOOP_MAX;
  const rendered = loop ? Array.from({ length: COPIES }, () => slides).flat() : slides;
  const home = loop ? count : 0; // index of the first slide in the middle copy

  const track = useRef<HTMLUListElement>(null);
  const [pos, setPos] = useState(home); // index into `rendered` of the slide mostly in view
  const posRef = useRef(pos);
  useEffect(() => {
    posRef.current = pos;
  }, [pos]);
  const active = pos % count; // which post that is

  const left = useCallback((i: number) => {
    const el = track.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    return el && slide ? slide.offsetLeft - el.offsetLeft : null;
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const x = left(i);
      if (x !== null) track.current!.scrollTo({ left: x, behavior: "smooth" });
    },
    [left],
  );

  // Start on the middle copy, before the first paint, so there are posts on both sides.
  // The observer below then reports which slide is in view.
  useLayoutEffect(() => {
    const x = left(home);
    if (x !== null) track.current!.scrollTo({ left: x, behavior: "instant" });
  }, [home, left]);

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
  }, [rendered.length]);

  // When scrolling settles on an outer copy, jump back to the same post in the middle copy.
  useEffect(() => {
    const el = track.current;
    if (!el || !loop) return;
    let timer: ReturnType<typeof setTimeout>;
    const recenter = () => {
      const p = posRef.current;
      if (p >= count && p < 2 * count) return;
      const shift = p < count ? count : -count;
      const from = left(p);
      const to = left(p + shift);
      if (from === null || to === null) return;
      el.scrollTo({ left: el.scrollLeft + (to - from), behavior: "instant" });
      setPos(p + shift);
    };
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(recenter, 150);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      el.removeEventListener("scroll", onScroll);
    };
  }, [loop, count, left]);

  const step = (d: 1 | -1) => goTo(loop ? pos + d : Math.min(Math.max(pos + d, 0), count - 1));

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
            {active + 1} / {count}
          </p>
        </div>
        {count > 1 && (
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full bg-card"
              onClick={() => step(-1)}
              disabled={!loop && pos === 0}
              aria-label="Previous post"
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-9 rounded-full bg-card"
              onClick={() => step(1)}
              disabled={!loop && pos === count - 1}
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
        className="mx-[calc(50%-50vw)] flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-[calc((100vw-var(--slide))/2)] pb-2 outline-none scrollbar-none focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-scrollbar]:hidden"
      >
        {rendered.map((slide, i) => {
          const copy = loop && (i < count || i >= 2 * count);
          return (
            <li
              key={i}
              data-index={i}
              aria-roledescription="slide"
              aria-label={`${(i % count) + 1} of ${count}`}
              // The outer copies are repeats; screen readers only get the middle one.
              aria-hidden={copy || undefined}
              className={cn(
                "w-(--slide) shrink-0 snap-center transition-[opacity,scale] duration-300",
                i !== pos && "scale-[0.97] opacity-60",
              )}
            >
              {slide}
            </li>
          );
        })}
      </ul>

      {count > 1 && (
        <div className="flex justify-center gap-1.5">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              // Go to that post in the copy currently in view.
              onClick={() => goTo(pos - active + i)}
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
