"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { swipe } from "@/app/discover/actions";

/** "Match" a founder straight from the directory. When they tapped Match too, it is a match (toast, no interruption). */
export function LikeButton({ memberId, handle, initial }: { memberId: string; handle: string; initial: "none" | "liked" | "matched" }) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [busy, startTransition] = useTransition();

  if (state !== "none") {
    return (
      <Button variant="outline" disabled className="h-10 flex-1 rounded-xl">
        <Check /> {state === "matched" ? "Matched" : "Sent"}
      </Button>
    );
  }

  const like = () =>
    startTransition(async () => {
      const res = await swipe(memberId, true);
      if (!res.ok) {
        toast.error(res.message);
        return;
      }
      setState(res.matched ? "matched" : "liked");
      if (res.matched) {
        toast.success(`It's a match with @${handle}!`, {
          description: "They tapped Match first, so they follow you first. Then you follow back in Matches.",
          action: { label: "Matches", onClick: () => router.push("/matches") },
        });
      }
    });

  return (
    <Button
      onClick={like}
      disabled={busy}
      className="bg-brand h-10 flex-1 rounded-xl text-white shadow-md shadow-primary/20 hover:opacity-95"
    >
      Match
    </Button>
  );
}
