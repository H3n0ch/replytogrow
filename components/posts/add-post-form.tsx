"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { submitPost } from "@/app/my-posts/actions";

export function AddPostForm() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!url.trim()) return;
        start(async () => {
          const r = await submitPost(url);
          setResult(r);
          if (r.ok) setUrl("");
        });
      }}
    >
      <div className="flex gap-2">
        <Input
          placeholder="https://x.com/you/status/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          inputMode="url"
        />
        <Button type="submit" disabled={pending || !url.trim()}>
          {pending && <Loader2 className="animate-spin" />} Add post
        </Button>
      </div>
      {result && <p className={result.ok ? "text-sm text-primary" : "text-sm text-destructive"}>{result.message}</p>}
    </form>
  );
}
