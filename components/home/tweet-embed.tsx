"use client";

import { useEffect, useRef } from "react";

type Twttr = { widgets: { load: (el?: HTMLElement | null) => void } };
declare global {
  interface Window {
    twttr?: Twttr;
  }
}

const WIDGETS_SRC = "https://platform.twitter.com/widgets.js";
let widgets: Promise<Twttr | null> | null = null;

/** Loads X's official embed script once per page. */
function loadWidgets(): Promise<Twttr | null> {
  widgets ??= new Promise((resolve) => {
    if (window.twttr?.widgets) return resolve(window.twttr);
    const s = document.createElement("script");
    s.src = WIDGETS_SRC;
    s.async = true;
    s.onload = () => resolve(window.twttr ?? null);
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
  });
  return widgets;
}

const POST_URL = /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

/**
 * The post itself, rendered by X's official embed widget from a blockquote.
 * The widget swaps the blockquote for its own iframe, so the markup is set as HTML that React does not track.
 * It is built only from the handle and numeric id matched above. Shows nothing for a link that is not a post.
 */
export function TweetEmbed({ url }: { url: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const match = POST_URL.exec(url);
  const html = match
    ? `<blockquote class="twitter-tweet" data-theme="dark" data-dnt="true" data-conversation="none"><a href="https://twitter.com/${match[1]}/status/${match[2]}">Loading post</a></blockquote>`
    : "";

  useEffect(() => {
    if (!html) return;
    let cancelled = false;
    void loadWidgets().then((t) => {
      if (!cancelled) t?.widgets.load(ref.current);
    });
    return () => {
      cancelled = true;
    };
  }, [html]);

  if (!html) return null;
  return (
    <div
      ref={ref}
      className="min-h-24 [&_.twitter-tweet]:!my-0 [&_blockquote]:text-sm [&_blockquote]:text-muted-foreground"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
