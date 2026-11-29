"use client";

import { useFormStatus } from "react-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Submit button for the checkout form; shows progress while Dodo's checkout page loads. */
export function PayButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      disabled={pending}
      className="bg-brand h-12 w-full rounded-xl text-base text-white shadow-lg shadow-primary/25 hover:opacity-95"
    >
      {pending ? (
        <>
          <Loader2 className="animate-spin" /> Opening secure checkout…
        </>
      ) : (
        <>
          {label} <ArrowRight />
        </>
      )}
    </Button>
  );
}
