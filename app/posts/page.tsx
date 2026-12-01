import type { Metadata } from "next";
import { ErrorPanel } from "@/components/error-panel";
import { Field, FilterActions, Select, TextInput } from "@/components/filter-bar";
import { Pager } from "@/components/pager";
import { PostBubble } from "@/components/post-bubble";
import { PageHeader } from "@/components/ui";
import { FEED_PAGE_SIZE, listPosts, MEDIA_FILTERS, parsePostFilters, POST_SORTS } from "@/lib/queries";
import type { FeedPost } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Posts" };

export default async function PostsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const f = parsePostFilters(params);

  let result: { posts: FeedPost[]; total: number | null } | null = null;
  let error: unknown = null;
  try {
    result = await listPosts(f);
  } catch (e) {
    error = e;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Posts" subtitle="The latest posts saved from every scraped channel" />

      <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
        <Field label="Search post text" grow>
          <TextInput type="search" name="q" defaultValue={f.q} placeholder="Words in the post" />
        </Field>
        <Field label="Media">
          <Select name="media" defaultValue={f.media} options={MEDIA_FILTERS} />
        </Field>
        <Field label="Views from">
          <TextInput name="views" inputMode="numeric" defaultValue={f.minViews || ""} placeholder="0" className="w-28" />
        </Field>
        <Field label="Links">
          <Select name="links" defaultValue={f.withLinks ? "1" : ""} options={{ "": "With or without", "1": "Only posts with links" }} />
        </Field>
        <Field label="Sort by">
          <Select name="sort" defaultValue={f.sort} options={POST_SORTS} />
        </Field>
        <FilterActions resetHref="/posts" />
      </form>

      {error ? (
        <div className="mt-6">
          <ErrorPanel error={error} />
        </div>
      ) : result && result.posts.length ? (
        <>
          <div className="chat-wall mt-5 space-y-4 rounded-2xl p-4 sm:p-7">
            {result.posts.map((p) => (
              <PostBubble key={`${p.channel_detail_id}-${p.post_id}`} post={p} clamp showChannel />
            ))}
          </div>
          <Pager base="/posts" params={params} page={f.page} pageSize={FEED_PAGE_SIZE} total={result.total} shown={result.posts.length} approx />
        </>
      ) : (
        <p className="card mt-5 px-6 py-12 text-center text-[14px] text-muted">
          No posts match these filters. Clear the search or set Media to Any media.
        </p>
      )}
    </div>
  );
}
