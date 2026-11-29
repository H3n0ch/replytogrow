// Test founders for walking through the customer journey locally.
//
//   node scripts/test-members.mjs seed    add 20 test members (replaces earlier test members)
//   node scripts/test-members.mjs clean   remove all test members and everything they created
//
// Test members are marked by x_user_id "test_…" and handles "rtgtest_…", and "(test)" in the name.
// They cannot sign in with X: use http://localhost:3000/dev (development only) to log in as one.
// Needs supabase/migrations/20261129_mvp.sql.
// Note: they live in the database from .env.local. If that is your live database, real visitors can see
// paid test members (landing page avatars and counts, swipe deck) until you run "clean".

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = {};
for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=\s*"?([^"\s#]*)/);
  if (m) env[m[1]] = m[2];
}
if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing in .env.local");
  process.exit(1);
}
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const PEOPLE = [
  ["maya", "Maya", "Habit tracker for remote teams", ["SaaS", "No-code"]],
  ["jonas", "Jonas", "AI that writes your changelog", ["AI", "Dev tools"]],
  ["lena", "Lena", "Figma plugin for accessible colors", ["Indie hacking", "Creator"]],
  ["omar", "Omar", "Cold email tool for agencies", ["Marketing", "SaaS"]],
  ["sofia", "Sofia", "Newsletter about bootstrapping in Europe", ["Creator", "Indie hacking"]],
  ["kenji", "Kenji", "Mobile app for language tandem partners", ["AI", "Indie hacking"]],
  ["ana", "Ana", "Stripe analytics for indie SaaS", ["SaaS", "Indie hacking"]],
  ["lukas", "Lukas", "No-code CRM for coaches", ["No-code", "SaaS"]],
  ["priya", "Priya", "AI interview prep for developers", ["AI", "Dev tools"]],
  ["tom", "Tom", "Shopify app for bundle discounts", ["E-commerce", "SaaS"]],
  ["nina", "Nina", "Design system starter kit", ["Dev tools", "Creator"]],
  ["diego", "Diego", "Podcast clips with AI", ["AI", "Creator"]],
  ["emma", "Emma", "Invoicing for freelancers in the EU", ["SaaS", "E-commerce"]],
  ["felix", "Felix", "Open source uptime monitor", ["Dev tools", "Indie hacking"]],
  ["hana", "Hana", "Agency for SaaS landing pages", ["Marketing", "SaaS"]],
  ["ivan", "Ivan", "Chrome extension for focus", ["Indie hacking", "No-code"]],
  ["julia", "Julia", "Marketplace for used lab gear", ["E-commerce", "Marketing"]],
  ["kai", "Kai", "Tiny games for your browser tab", ["Indie hacking", "Creator"]],
  ["lara", "Lara", "Notion templates for founders", ["Creator", "No-code"]],
  ["max", "Max", "Waitlist tool with referrals", ["SaaS", "Marketing"]],
];

const NOTES = [
  "Day 12 of building in public. What was your first growth channel?",
  "Rewrote my landing page headline 4 times this week.",
  "Finally hit $100 MRR. Here's what worked.",
  null,
  "How do you decide what to build next?",
  null,
];

async function clean() {
  const { data: test } = await db.from("members").select("id").like("x_user_id", "test_%");
  const ids = (test ?? []).map((m) => m.id);
  if (ids.length === 0) return console.log("No test members found.");
  // Most rows cascade with the member. Rows in the old replies tables (from before the MVP, no longer used
  // by the app) reference members without cascade, so clear those first.
  const { data: replies } = await db
    .from("replies")
    .select("id")
    .or(`member_id.in.(${ids.join(",")}),target_member_id.in.(${ids.join(",")})`);
  const replyIds = (replies ?? []).map((r) => r.id);
  if (replyIds.length) {
    await db.from("point_events").delete().in("reply_id", replyIds);
    await db.from("replies").delete().in("id", replyIds);
  }
  const { error } = await db.from("members").delete().in("id", ids);
  if (error) throw error;
  console.log(`Removed ${ids.length} test members.`);
}

async function seed() {
  await clean();
  const now = Date.now();
  const HOUR = 60 * 60 * 1000;
  const rows = PEOPLE.map(([slug, name, building, niches], i) => {
    const paid = i < 16; // last 4 are still at the pay step
    const joined = new Date(now - (i % 10) * 24 * HOUR).toISOString();
    return {
      x_user_id: `test_${String(i + 1).padStart(2, "0")}`,
      handle: `rtgtest_${slug}`.slice(0, 15),
      name: `${name} (test)`,
      display_name: `${name} (test)`,
      avatar_url: `https://api.dicebear.com/9.x/notionists/png?seed=${slug}&backgroundColor=e0f2fe,dcfce7,fef9c3`,
      followers_count: [0, 12, 48, 130, 260, 410][i % 6],
      bio: `Test account. Building: ${building.toLowerCase()}. Posting progress every week.`,
      niches,
      niche: niches[0],
      status: paid ? "active" : "pending",
      paid,
      paid_at: paid ? joined : null,
      onboarded_at: joined,
      last_active_at: new Date(now - i * HOUR).toISOString(),
      created_at: new Date(now - (20 - i) * HOUR).toISOString(),
    };
  });
  const { data: inserted, error } = await db.from("members").insert(rows).select("id, handle, paid");
  if (error) throw error;

  // Shared posts from the first 6 test members, so feeds have something in them.
  // The post ids are made up, so the X embed stays empty; "View on X" still shows.
  const posts = inserted.slice(0, 6).map((m, i) => {
    const sharedAt = new Date(now - (i * 3 + 1) * HOUR).toISOString();
    return {
      member_id: m.id,
      x_post_id: `${1000 + i}`,
      url: `https://x.com/${m.handle}/status/${1000 + i}`,
      note: NOTES[i],
      posted_at: sharedAt,
      created_at: sharedAt,
    };
  });
  const { error: postErr } = await db.from("posts").insert(posts);
  if (postErr) throw postErr;

  // The first 8 test members already liked every real member: liking them back is an instant match.
  const { data: real } = await db
    .from("members")
    .select("id, handle")
    .not("x_user_id", "like", "test_%")
    .not("onboarded_at", "is", null);
  const likes = [];
  for (const t of inserted.slice(0, 8)) for (const r of real ?? []) likes.push({ from_member: t.id, to_member: r.id, liked: true });
  if (likes.length) {
    const { error: likeErr } = await db.from("swipes").insert(likes);
    if (likeErr) throw likeErr;
  }

  console.log(`Added ${inserted.length} test members (${inserted.filter((m) => m.paid).length} paid, 4 at the pay step).`);
  console.log(`6 shared a post. 8 already liked: ${(real ?? []).map((r) => "@" + r.handle).join(", ") || "(no onboarded real members yet)"}.`);
  console.log("Log in as anyone: http://localhost:3000/dev");
}

const cmd = process.argv[2];
if (cmd === "seed") await seed();
else if (cmd === "clean") await clean();
else console.log("Usage: node scripts/test-members.mjs seed|clean");
