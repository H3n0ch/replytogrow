import { PageShell } from "@/components/page-shell";
import { HOST_HANDLE, priceLadderText } from "@/lib/pricing";

export const metadata = { title: "Terms | Reply to Grow on X" };

export default function TermsPage() {
  return (
    <PageShell title="Terms" description="Last updated November 2026.">
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground">
        <p>
          Reply to Grow on X is a community where founders find each other and share their posts on X. By signing in you
          agree to these terms.
        </p>
        <h2>What we do</h2>
        <p>
          We show you founders in your niche. When two members pick each other, they match and join each other&apos;s
          network. You can share links to your own X posts, and you see the posts your network shares. What anyone does
          on X after that is up to them.
        </p>
        <h2>X data</h2>
        <p>We read your public profile. We never post or act on your behalf.</p>
        <h2>No engagement trading</h2>
        <p>
          Members may not request, coordinate or trade likes, replies, reposts or follows on X. We remove members who
          do.
        </p>
        <h2>Your responsibilities</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Only share posts you wrote from your own account.</li>
          <li>Follow X&apos;s rules. You are responsible for what you post on X.</li>
          <li>One account per person. No bots, no automation.</li>
        </ul>
        <p>We can hide posts and pause or remove accounts that break these rules, without a refund.</p>
        <h2>Pricing</h2>
        <p>
          The price depends on how many members have joined: {priceLadderText()} Members who join free keep their
          access and are never charged later. Paid access is a one time payment for lifetime access to the service as
          it exists, processed by Dodo Payments as merchant of record. The price shown when you join is the price you
          pay. &quot;Lifetime&quot; means for as long as Reply to Grow on X operates.
        </p>
        <h2>Digital access</h2>
        <p>
          Access starts immediately after joining. For paid access, EU customers agree at checkout that they lose
          their 14-day withdrawal right once access starts.
        </p>
        <h2>No guarantees</h2>
        <p>
          We help you find founders who see your posts, but we cannot promise any number of followers, impressions,
          likes or replies. Members are never required to engage with your posts. X controls its own algorithm. The
          service is provided as is.
        </p>
        <h2>Not affiliated with X</h2>
        <p>Reply to Grow on X is an independent service and is not affiliated with or endorsed by X Corp.</p>
        <h2>Contact</h2>
        <p>
          Questions: <a className="text-foreground underline" href={`https://x.com/${HOST_HANDLE}`}>@{HOST_HANDLE}</a> on X.
        </p>
      </div>
    </PageShell>
  );
}
