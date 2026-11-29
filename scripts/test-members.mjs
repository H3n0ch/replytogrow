// Test founders for walking through the customer journey locally.
//
//   node scripts/test-members.mjs seed    add 20 test members (replaces earlier test members)
//   node scripts/test-members.mjs clean   remove all test members and everything they created
//
// Test members are marked by x_user_id "test_…" and handles "rtgtest_…", and "(test)" in the name.
// They cannot sign in with X: use http://localhost:3000/dev (development only) to log in as one.
// Note: they live in the database from .env.local. If that is your live database, real visitors can see
// active test members (e.g. landing page avatars) until you run "clean".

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
  ["maya", "Maya", "Habit tracker for remote teams", "building", ["SaaS", "Productivity"], ["replies", "feedback"]],
  ["jonas", "Jonas", "AI that writes your changelog", "launched", ["AI", "Dev Tools"], ["feedback", "customers"]],
  ["lena", "Lena", "Figma plugin for accessible colors", "revenue", ["Design", "Bootstrapped"], ["customers"]],
  ["omar", "Omar", "Cold email tool for agencies", "building", ["Marketing", "B2B"], ["replies", "collabs"]],
  ["sofia", "Sofia", "Newsletter about bootstrapping in Europe", "launched", ["Creator", "Bootstrapped"], ["replies"]],
  ["kenji", "Kenji", "Mobile app for language tandem partners", "idea", ["Mobile", "Consumer"], ["feedback"]],
  ["ana", "Ana", "Stripe analytics for indie SaaS", "revenue", ["SaaS", "Fintech"], ["customers", "replies"]],
  ["lukas", "Lukas", "No-code CRM for coaches", "building", ["No-code", "SaaS"], ["feedback", "replies"]],
  ["priya", "Priya", "AI interview prep for developers", "launched", ["AI", "Consumer"], ["replies", "collabs"]],
  ["tom", "Tom", "Shopify app for bundle discounts", "revenue", ["E-commerce", "SaaS"], ["customers"]],
  ["nina", "Nina", "Design system starter kit", "building", ["Design", "Dev Tools"], ["feedback"]],
  ["diego", "Diego", "Podcast clips with AI", "idea", ["AI", "Creator"], ["replies", "feedback"]],
  ["emma", "Emma", "Invoicing for freelancers in the EU", "launched", ["Fintech", "Productivity"], ["customers"]],
  ["felix", "Felix", "Open source uptime monitor", "building", ["Dev Tools", "Indie Hacking"], ["collabs", "replies"]],
  ["hana", "Hana", "Agency for SaaS landing pages", "revenue", ["Agency", "Marketing"], ["customers", "collabs"]],
  ["ivan", "Ivan", "Chrome extension for focus", "launched", ["Productivity", "Indie Hacking"], ["replies"]],
  ["julia", "Julia", "B2B marketplace for used lab gear", "idea", ["B2B", "E-commerce"], ["feedback"]],
  ["kai", "Kai", "Tiny games for your browser tab", "building", ["Consumer", "Indie Hacking"], ["replies", "feedback"]],
  ["lara", "Lara", "Notion templates for founders", "revenue", ["Creator", "No-code"], ["customers"]],
  ["max", "Max", "Waitlist tool with referrals", "building", ["SaaS", "Marketing"], ["replies", "feedback"]],
];

const POSTS = [
  "Day 12 of building in public. Shipped onboarding emails today, 3 signups so far. What was your first growth channel?",
  "Hot take: your landing page headline matters more than your logo. Rewrote mine 4 times this week.",
  "Finally hit $100 MRR. Small number, huge feeling. Here's what worked: talking to 30 users one by one.",
  "Spent the weekend killing features instead of adding them. The product feels twice as fast now.",
  "Asking founders: how do you decide what to build next? Gut, data, or loudest customer?",
  "Launched on a Tuesday, got 0 upvotes. Relaunched with a better demo video, got 140. Video matters.",
];

async function clean() {
  const { data: test } = await db.from("members").select("id").like("x_user_id", "test_%");
  const ids = (test ?? []).map((m) => m.id);
  if (ids.length === 0) return console.log("No test members found.");
  // Most rows cascade with the member. Replies to/from test members (and the point events of approved ones)
  // reference them without cascade, so clear those first.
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
  const rows = PEOPLE.map(([slug, name, oneLiner, stage, niches, lookingFor], i) => ({
    x_user_id: `test_${String(i + 1).padStart(2, "0")}`,
    handle: `rtgtest_${slug}`.slice(0, 15),
    name: `${name} (test)`,
    display_name: `${name} (test)`,
    avatar_url: `https://api.dicebear.com/9.x/notionists/png?seed=${slug}&backgroundColor=e0f2fe,dcfce7,fef9c3`,
    followers_count: [0, 12, 48, 130, 260, 410][i % 6],
    one_liner: oneLiner,
    bio: `Test account. Building ${oneLiner.toLowerCase()}. Posting progress every week.`,
    stage,
    niches,
    looking_for: lookingFor,
    status: i >= 16 ? "pending" : "active", // last 4 are pending (not approved yet)
    onboarded_at: new Date(now - (i % 10) * 24 * 60 * 60 * 1000).toISOString(), // some count as "new this week"
    created_at: new Date(now - (20 - i) * 60 * 60 * 1000).toISOString(),
  }));
  const { data: inserted, error } = await db.from("members").insert(rows).select("id, handle, status");
  if (error) throw error;

  // Fresh posts for the first 6 active test members, so circles have something to reply to.
  const posts = inserted.slice(0, 6).map((m, i) => ({
    member_id: m.id,
    x_post_id: `test_post_${i + 1}`,
    url: `https://x.com/${m.handle}/status/${1000 + i}`,
    text: POSTS[i],
    posted_at: new Date(now - (i * 3 + 1) * 60 * 60 * 1000).toISOString(),
  }));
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

  console.log(`Added ${inserted.length} test members (${inserted.filter((m) => m.status === "active").length} active, 4 pending).`);
  console.log(`6 have a fresh post. 8 already liked: ${(real ?? []).map((r) => "@" + r.handle).join(", ") || "(no onboarded real members yet)"}.`);
  console.log("Log in as anyone: http://localhost:3000/dev");
}

const cmd = process.argv[2];
if (cmd === "seed") await seed();
else if (cmd === "clean") await clean();
else console.log("Usage: node scripts/test-members.mjs seed|clean");
