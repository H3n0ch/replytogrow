import type { ReactNode } from "react";

export function PageShell({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      {description && <p className="mt-2 text-muted-foreground">{description}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}

export function PageSkeleton() {
  return <div className="h-32 animate-pulse rounded-xl bg-muted/40" />;
}
