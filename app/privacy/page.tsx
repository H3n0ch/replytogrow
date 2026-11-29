import { PageShell } from "@/components/page-shell";
import { HOST_HANDLE } from "@/lib/pricing";

export const metadata = { title: "Privacy | Reply to Grow" };

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy" description="Last updated November 2026.">
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground">
        <p>We collect as little as we can. Here is everything.</p>
        <h2>From X, when you sign in</h2>
        <p>
          Your X user id, handle, name, profile picture and follower count. We ask X only for read access to your
          profile. We do not store your X access token, so we cannot act on your account later.
        </p>
        <h2>What you give us</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your email (private, only for account and seat notices).</li>
          <li>Your card: display name, niches, one liner, website, stage, bio, what you are looking for.</li>
          <li>Links to your public posts and replies on X, and the public text of those posts.</li>
        </ul>
        <h2>What other members see</h2>
        <p>
          Your card, your handle and profile picture, the posts you add to the queue, your points and leaderboard rank.
          Never your email.
        </p>
        <h2>Payments</h2>
        <p>
          Payments are handled by Dodo Payments. We never see your card details. We store the payment id, amount and the
          email Dodo gives us.
        </p>
        <h2>Where data lives</h2>
        <p>
          In our database at Supabase. The site is hosted on Netlify. We use a session cookie to keep you signed in and
          nothing else: no ads, no tracking pixels.
        </p>
        <h2>Deleted posts</h2>
        <p>If you delete a post on X, remove it from your queue in the app or ask us, and we delete our copy.</p>
        <h2>Your rights</h2>
        <p>
          You can ask us to export or delete your data at any time. Message{" "}
          <a className="text-foreground underline" href={`https://x.com/${HOST_HANDLE}`}>@{HOST_HANDLE}</a> on X.
        </p>
      </div>
    </PageShell>
  );
}
