"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Check, Circle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MemberCard } from "@/components/member-card";
import { saveCard } from "@/app/onboarding/actions";
import {
  LIMITS,
  LOOKING_FOR,
  MAX_NICHES,
  NICHES,
  STAGES,
  cardStrength,
  type CardDraft,
  type CardInput,
} from "@/lib/profile";
import { cn } from "@/lib/utils";

type Props = {
  handle: string;
  avatarUrl: string | null;
  followers: number | null;
  initial: CardDraft;
  isEdit: boolean;
};

export function CardForm({ handle, avatarUrl, followers, initial, isEdit }: Props) {
  const [d, setD] = useState<CardDraft>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();
  const set = <K extends keyof CardDraft>(k: K, v: CardDraft[K]) => setD((p) => ({ ...p, [k]: v }));
  const toggle = (k: "niches" | "lookingFor", v: string, max = 99) =>
    setD((p) => {
      const has = p[k].includes(v);
      if (!has && p[k].length >= max) return p;
      return { ...p, [k]: has ? p[k].filter((x) => x !== v) : [...p[k], v] };
    });

  const strength = cardStrength(d);

  function submit() {
    setErrors({});
    startTransition(async () => {
      const res = await saveCard(d as unknown as CardInput);
      if (res && !res.ok) setErrors(res.errors);
    });
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <form
        className="space-y-10"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Section title="Required" subtitle="The two things we need before your card goes live.">
          <Field label="Email" error={errors.email}>
            <Input
              type="email"
              placeholder="you@company.com"
              value={d.email}
              onChange={(e) => set("email", e.target.value)}
              autoComplete="email"
            />
            <Hint>Private, never shown on your card. Only for seat and account notices.</Hint>
          </Field>
          <Field
            label="Niches"
            aside={`${d.niches.length}/${MAX_NICHES}`}
            error={errors.niches}
            hint="Who sees your posts first in their queue."
          >
            <div className="flex flex-wrap gap-2">
              {NICHES.map((n) => (
                <Chip
                  key={n}
                  active={d.niches.includes(n)}
                  disabled={!d.niches.includes(n) && d.niches.length >= MAX_NICHES}
                  onClick={() => toggle("niches", n, MAX_NICHES)}
                >
                  {n}
                </Chip>
              ))}
            </div>
          </Field>
          <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-card/60 px-3 py-2 text-sm">
            <Check className="size-4 text-primary" /> X connected as <span className="font-medium">@{handle}</span>
          </div>
        </Section>

        <Section title="Basics">
          <Field label="Display name" aside={`${d.displayName.length}/${LIMITS.displayName}`} error={errors.displayName}>
            <Input
              maxLength={LIMITS.displayName}
              value={d.displayName}
              onChange={(e) => set("displayName", e.target.value)}
            />
          </Field>
          <Field label="X username" hint="Linked from your X account">
            <Input value={`@${handle}`} disabled />
          </Field>
        </Section>

        <Section title="What you're building" subtitle="The first thing people read on your card.">
          <Field label="One-liner" aside={`${d.oneLiner.length}/${LIMITS.oneLiner}`} error={errors.oneLiner}>
            <Input
              maxLength={LIMITS.oneLiner}
              placeholder="An AI inbox for indie SaaS support"
              value={d.oneLiner}
              onChange={(e) => set("oneLiner", e.target.value)}
            />
          </Field>
          <Field label="Website" error={errors.website}>
            <Input placeholder="yourproduct.com" value={d.website} onChange={(e) => set("website", e.target.value)} />
          </Field>
          <Field label="Stage">
            <div className="grid gap-2 sm:grid-cols-4">
              {STAGES.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => set("stage", d.stage === s.value ? null : s.value)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors",
                    d.stage === s.value ? "border-primary bg-primary/10" : "border-border/60 hover:bg-muted/50",
                  )}
                >
                  <p className="text-sm font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">{s.hint}</p>
                </button>
              ))}
            </div>
          </Field>
        </Section>

        <Section title="About you">
          <Field
            label="Bio"
            aside={`${d.bio.length}/${LIMITS.bio}`}
            error={errors.bio}
            hint="A line or two: who you are and what you care about."
          >
            <Textarea
              maxLength={LIMITS.bio}
              rows={3}
              placeholder="Ex-agency dev, now building tiny tools for indie makers."
              value={d.bio}
              onChange={(e) => set("bio", e.target.value)}
            />
          </Field>
          <Field label="Looking for" aside="optional, pick any">
            <div className="grid gap-2 sm:grid-cols-2">
              {LOOKING_FOR.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => toggle("lookingFor", l.value)}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors",
                    d.lookingFor.includes(l.value) ? "border-primary bg-primary/10" : "border-border/60 hover:bg-muted/50",
                  )}
                >
                  <p className="text-sm font-medium">{l.label}</p>
                  <p className="text-xs text-muted-foreground">{l.hint}</p>
                </button>
              ))}
            </div>
          </Field>
        </Section>

        {errors.form && <p className="text-sm text-destructive">{errors.form}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" size="lg" className="h-11 px-6" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {isEdit ? "Save card" : "Save and continue"}
          </Button>
          <p className="text-xs text-muted-foreground">You can change all of this later.</p>
        </div>
      </form>

      <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
        <div>
          <p className="mb-1 text-sm font-medium">Live preview</p>
          <p className="mb-3 text-xs text-muted-foreground">Your card, as other members see it.</p>
          <MemberCard
            m={{
              handle,
              avatarUrl,
              followers,
              displayName: d.displayName || null,
              oneLiner: d.oneLiner || null,
              website: d.website || null,
              stage: d.stage,
              bio: d.bio || null,
              niches: d.niches,
              lookingFor: d.lookingFor,
            }}
          />
        </div>
        <div className="rounded-xl border border-border/60 bg-card/60 p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Card strength</span>
            <span className="font-mono text-primary">{strength.pct}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${strength.pct}%` }} />
          </div>
          <ul className="mt-4 space-y-1.5 text-sm">
            {strength.items.map((i) => (
              <li key={i.label} className={cn("flex items-center gap-2", i.done ? "text-foreground" : "text-muted-foreground")}>
                {i.done ? <Check className="size-3.5 text-primary" /> : <Circle className="size-3.5" />}
                {i.label}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  aside,
  hint,
  error,
  children,
}: {
  label: string;
  aside?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <Label>{label}</Label>
        {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
      </div>
      {hint && <Hint>{hint}</Hint>}
      {children}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}

function Chip({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition-colors disabled:opacity-40",
        active ? "border-primary bg-primary text-primary-foreground" : "border-border/60 hover:bg-muted/50",
      )}
    >
      {children}
    </button>
  );
}
