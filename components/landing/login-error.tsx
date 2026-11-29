"use client";

import { useSearchParams } from "next/navigation";

const MESSAGES: Record<string, string> = {
  denied: "You cancelled the X login. Try again whenever you are ready.",
  state: "The login link expired. Please try again.",
  x: "X did not let us finish the login. Please try again in a minute.",
};

export function LoginError() {
  const code = useSearchParams().get("login_error");
  if (!code) return null;
  return (
    <div className="mx-auto mt-4 max-w-md rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-2 text-center text-sm text-destructive">
      {MESSAGES[code] ?? MESSAGES.x}
    </div>
  );
}
