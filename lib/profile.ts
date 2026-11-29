import { z } from "zod";

/** Shared by the onboarding form (client) and the save action (server). */

export const NICHES = [
  "SaaS", "AI", "Indie Hacking", "Dev Tools", "Design", "Marketing", "B2B", "E-commerce",
  "Consumer", "Fintech", "Creator", "Bootstrapped", "No-code", "Mobile", "Agency", "Productivity",
] as const;
export const MAX_NICHES = 5;

export const STAGES = [
  { value: "idea", label: "Idea", hint: "Exploring the problem" },
  { value: "building", label: "Building", hint: "Shipping the first version" },
  { value: "launched", label: "Launched", hint: "Live with real users" },
  { value: "revenue", label: "Revenue", hint: "Customers are paying" },
] as const;

export const LOOKING_FOR = [
  { value: "replies", label: "Replies", hint: "Real conversations on your posts" },
  { value: "feedback", label: "Feedback", hint: "Eyes on your product" },
  { value: "collabs", label: "Collabs", hint: "Build with others" },
  { value: "customers", label: "Customers", hint: "Find your buyers" },
] as const;

export const LIMITS = { displayName: 60, oneLiner: 200, bio: 280 };

const optionalText = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v));

export const cardSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  niches: z
    .array(z.enum(NICHES))
    .min(1, "Pick at least one niche")
    .max(MAX_NICHES, `Pick up to ${MAX_NICHES} niches`),
  displayName: optionalText(LIMITS.displayName),
  oneLiner: optionalText(LIMITS.oneLiner),
  website: z
    .string()
    .trim()
    .max(200)
    .transform((v) => (v === "" ? null : /^https?:\/\//i.test(v) ? v : `https://${v}`))
    .refine((v) => v === null || /^https?:\/\/[^\s.@\/]+\.[^\s@]+$/i.test(v), "Enter a website like yourproduct.com, not an email"),
  stage: z.enum(["idea", "building", "launched", "revenue"]).nullable(),
  bio: optionalText(LIMITS.bio),
  lookingFor: z.array(z.enum(["replies", "feedback", "collabs", "customers"])).max(4),
});

export type CardInput = z.input<typeof cardSchema>;

export type CardDraft = {
  email: string;
  niches: string[];
  displayName: string;
  oneLiner: string;
  website: string;
  stage: string | null;
  bio: string;
  lookingFor: string[];
};

/** Card strength checklist, same idea as a profile completeness meter. */
export function cardStrength(d: CardDraft) {
  const items = [
    { label: "Connect your X account", done: true },
    { label: "Add your email", done: /.+@.+\..+/.test(d.email) },
    { label: "Say what you're building", done: d.oneLiner.trim().length >= 10 },
    { label: "Add your website", done: d.website.trim().length > 3 },
    { label: "Write a short bio", done: d.bio.trim().length >= 20 },
    { label: "Pick 2+ niches", done: d.niches.length >= 2 },
    { label: "Say what you're looking for", done: d.lookingFor.length > 0 },
  ];
  const pct = Math.round((items.filter((i) => i.done).length / items.length) * 100);
  return { items, pct };
}
