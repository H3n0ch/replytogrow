import { PageShell } from "@/components/page-shell";
import { HOST_HANDLE, priceLadderText } from "@/lib/pricing";

export const metadata = { title: "Terms | Reply to Grow" };

export default function TermsPage() {
  return (
    <PageShell title="Terms" description="Last updated November 2026.">
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground [&_h2]:mt-8 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-foreground">
        <p>
          Reply to Grow is a community where founders reply to each other&apos;s posts on X. By signing in you agree to
          these terms.
        </p>
        <h2>What we do</h2>
        <p>
          We show you posts from other members, check the reply links you submit, and award points for genuine replies.
          Points decide how high your own posts appear in other members&apos; queues.
        </p>
        <h2>What we never do</h2>
        <p>
          We have read only access to X. We never post, like, follow, repost or send messages on your behalf. Every
          reply is written and posted by you.
        </p>
        <h2>Your responsibilities</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Write real, specific replies. Generic praise, copy paste and AI spam get rejected.</li>
          <li>Only submit replies you wrote from your own account.</li>
          <li>Follow X&apos;s rules. You are responsible for what you post on X.</li>
          <li>One account per person. No bots, no automation, no point farming.</li>
        </ul>
        <p>
          We can reject replies, remove points, hide posts, pause or remove accounts that break these rules, without a
          refund.
        </p>
        <h2>Pricing</h2>
        <p>
          Access is a one time payment for lifetime access to the service as it exists, processed by Dodo Payments as
          merchant of record. The price depends on how many members have paid: {priceLadderText()} The price shown at
          checkout is the price you pay. &quot;Lifetime&quot; means for as long as Reply to Grow operates. Access starts
          right after payment, so payments are non-refundable.
        </p>
        <h2>No guarantees</h2>
        <p>
          We help you get seen, but we cannot promise any number of followers, impressions or replies. X controls its own
          algorithm. The service is provided as is.
        </p>
        <h2>Not affiliated with X</h2>
        <p>Reply to Grow is an independent service and is not affiliated with or endorsed by X Corp.</p>
        <h2>Contact</h2>
        <p>
          Questions: <a className="text-foreground underline" href={`https://x.com/${HOST_HANDLE}`}>@{HOST_HANDLE}</a> on X.
        </p>
      </div>
    </PageShell>
  );
}
