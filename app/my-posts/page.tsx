import { Suspense } from "react";
import { ExternalLink, MessageSquareReply, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PageShell, PageSkeleton } from "@/components/page-shell";
import { AddPostForm } from "@/components/posts/add-post-form";
import { removePost, toggleDailyThread } from "@/app/my-posts/actions";
import { requireActiveMember } from "@/lib/member";
import { getInbox } from "@/lib/inbox";
import { db } from "@/lib/supabase";
import { QUEUE_WINDOW_H } from "@/lib/queue";
import { hoursAgoIso, timeAgo } from "@/lib/time";

export default function MyPostsPage() {
  return (
    <PageShell title="My posts" description="Add your newest post. Your matches reply to it.">
      <Suspense fallback={<PageSkeleton />}>
        <MyPosts />
      </Suspense>
    </PageShell>
  );
}

async function MyPosts() {
  const me = await requireActiveMember();
  const since = hoursAgoIso(QUEUE_WINDOW_H);

  const [{ data: posts }, inbox] = await Promise.all([
    db()
      .from("posts")
      .select("id, url, text, posted_at, is_daily_thread")
      .eq("member_id", me.id)
      .eq("hidden", false)
      .gte("posted_at", since)
      .order("posted_at", { ascending: false }),
    getInbox(me.id, me.replies_seen_at),
  ]);

  // Opening this page marks replies as seen, which clears the header badge.
  await db().from("members").update({ replies_seen_at: new Date().toISOString() }).eq("id", me.id);

  return (
    <div className="space-y-12">
      <section id="replies" className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Replies to you</h2>
          <p className="text-sm text-muted-foreground">
            Reply back on X. A conversation where you answer is the strongest signal X has, and it pushes your post
            further.
          </p>
        </div>
        {inbox.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No replies yet. Add a post below and reply to your matches, so they reply back.
          </p>
        ) : (
          <ul className="space-y-3">
            {inbox.map((r) => (
              <li
                key={r.id}
                className={`rounded-xl border p-4 ${r.isNew ? "border-primary/40 bg-primary/5" : "border-border/60 bg-card/60"}`}
              >
                <div className="flex items-center gap-2 text-sm">
                  <Avatar className="size-6">
                    {r.from.avatarUrl && <AvatarImage src={r.from.avatarUrl} alt="" />}
                    <AvatarFallback>{r.from.handle.slice(0, 1).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <span className="font-medium">@{r.from.handle}</span>
                  <span className="text-muted-foreground">replied · {timeAgo(r.createdAt)}</span>
                  {r.isNew && <span className="ml-auto text-xs text-primary">New</span>}
                </div>
                {r.text && <p className="mt-2 line-clamp-3 text-sm whitespace-pre-line text-muted-foreground">{r.text}</p>}
                <Button asChild size="sm" className="mt-3">
                  <a href={r.url} target="_blank" rel="noreferrer">
                    <MessageSquareReply /> Reply back on X
                  </a>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Add a post</h2>
          <p className="text-sm text-muted-foreground">
            Paste the link to one of your own posts from the last {QUEUE_WINDOW_H} hours. Your matches see your newest
            post and reply to it.
          </p>
        </div>
        <AddPostForm />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Your active posts ({posts?.length ?? 0}/3)</h2>
        {(posts ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No posts yet.</p>
        ) : (
          <ul className="space-y-3">
            {posts!.map((p) => (
              <li key={p.id} className="rounded-xl border border-border/60 bg-card/60 p-4">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {timeAgo(p.posted_at)}
                  {p.is_daily_thread && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-primary">
                      <Star className="size-3" /> Daily thread
                    </span>
                  )}
                </div>
                <p className="mt-1 line-clamp-4 text-sm whitespace-pre-line">{p.text}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <a href={p.url} target="_blank" rel="noreferrer">
                      Open on X <ExternalLink />
                    </a>
                  </Button>
                  {me.is_host && (
                    <form action={toggleDailyThread.bind(null, p.id)}>
                      <Button size="sm" variant="outline" type="submit">
                        <Star /> {p.is_daily_thread ? "Unmark daily thread" : "Mark as daily thread"}
                      </Button>
                    </form>
                  )}
                  <form action={removePost.bind(null, p.id)}>
                    <Button size="sm" variant="ghost" type="submit">
                      Remove
                    </Button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
