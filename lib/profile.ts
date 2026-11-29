/** Shared by the niche picker (client), the save action (server) and the member card. */

export const NICHES = [
  "SaaS", "AI", "Indie hacking", "E-commerce", "Dev tools", "Marketing", "Creator", "No-code",
] as const;
export const MIN_NICHES = 1;
export const MAX_NICHES = 3;

/** A network starts to feel alive at this many matches. Below it, the feed also shows niche posts. */
export const NETWORK_GOAL = 5;

export const NOTE_MAX = 140;

/** Optional card fields from before the MVP. Still shown on cards that have them. */
export const STAGES = [
  { value: "idea", label: "Idea" },
  { value: "building", label: "Building" },
  { value: "launched", label: "Launched" },
  { value: "revenue", label: "Revenue" },
] as const;

export const LOOKING_FOR = [
  { value: "replies", label: "Conversations" },
  { value: "feedback", label: "Feedback" },
  { value: "collabs", label: "Collabs" },
  { value: "customers", label: "Customers" },
] as const;
