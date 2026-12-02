import { PageShell } from "@/components/page-shell";
import { HOST_HANDLE } from "@/lib/pricing";

export const metadata = { title: "Privacy | Reply to Grow on X" };

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy" description="Last updated November 2026.">
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground">
        <p>We collect as little as we can. Here is everything.</p>
        <h2>From X, when you sign in</h2>
        <p>
          Your public X profile: user id, handle, name, profile picture, bio and follower count. We ask X only for read
          access. We do not store your X access token, so we cannot act on your account later.
        </p>
        <h2>What you give us</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>The niches you pick.</li>
          <li>Who you pick and skip, and your matches.</li>
          <li>Links to your own public X posts that you share, and the optional note you add.</li>
          <li>The time you agreed at checkout that access starts immediately.</li>
        </ul>
        <h2>What other members see</h2>
        <p>
          Your name, handle, profile picture, bio and niches, and the posts you share. A member only learns that you
          picked them when they pick you too. We do not look at what you or anyone else does on X.
        </p>
        <h2>Payments</h2>
        <p>
          Payments are handled by Dodo Payments. We never see your card details. We store the payment id, amount and the
          email Dodo gives us.
        </p>
        <h2>Where data lives</h2>
        <p>
          In our database at Supabase. The site is hosted on Netlify. We use a session cookie to keep you signed in and
          nothing else: no ads, no tracking pixels. Shared posts are shown with X&apos;s official embed, which is loaded
          from X when you open your feed.
        </p>
        <h2>Your rights</h2>
        <p>
          You can ask us to export or delete your data at any time. Message{" "}
          <a className="text-foreground underline" href={`https://x.com/${HOST_HANDLE}`}>@{HOST_HANDLE}</a> on X.
        </p>
      </div>
    </PageShell>
  );
}
