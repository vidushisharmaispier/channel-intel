import Link from "next/link";
import { Avatar } from "./avatar";
import { fmtCount, fmtDateTime, timeAgo } from "@/lib/format";
import type { FeedPost, Post } from "@/lib/types";

function mediaParts(post: Post): string[] {
  const parts: string[] = [];
  if (post.photo_count) parts.push(post.photo_count === 1 ? "1 photo" : `${post.photo_count} photos`);
  if (post.video_count) parts.push(post.video_count === 1 ? "1 video" : `${post.video_count} videos`);
  if (post.document_count) parts.push(post.document_count === 1 ? "1 file" : `${post.document_count} files`);
  if (post.has_other_media) parts.push("other media");
  return parts;
}

function shortUrl(url: string): string {
  try {
    const u = new URL(url);
    const path = u.pathname === "/" ? "" : u.pathname;
    const text = u.hostname.replace(/^www\./, "") + path + u.search;
    return text.length > 48 ? `${text.slice(0, 47)}…` : text;
  } catch {
    return url.length > 48 ? `${url.slice(0, 47)}…` : url;
  }
}

function safeHref(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

/** One post, drawn the way Telegram shows it: a message bubble. */
export function PostBubble({ post, clamp = false, showChannel = false }: { post: Post | FeedPost; clamp?: boolean; showChannel?: boolean }) {
  const media = mediaParts(post);
  const channel = showChannel ? (post as FeedPost).channel : null;
  const seen = new Set<string>();
  const links = (post.links ?? [])
    .map((l) => ({ url: l, href: safeHref(l), label: shortUrl(l) }))
    .filter((l) => l.href && !seen.has(l.label) && seen.add(l.label));

  return (
    <article className="flex items-end gap-3">
      {channel ? (
        <Link href={`/channels/${channel.id}`} className="mb-0.5 hidden sm:block" aria-label={channel.channel_name ?? channel.username}>
          <Avatar src={channel.avatar_url} name={channel.channel_name ?? channel.username} size={34} />
        </Link>
      ) : null}
      <div className="bubble min-w-0 flex-1 px-4 pt-3 pb-2.5">
        {channel ? (
          <Link href={`/channels/${channel.id}`} className="mb-1 block truncate text-[14px] font-semibold text-signal hover:underline">
            {channel.channel_name ?? `@${channel.username}`}
          </Link>
        ) : null}
        {post.is_forwarded ? (
          <p className="mb-1 text-[13px] text-signal">Forwarded{post.forwarded_from ? ` from ${post.forwarded_from}` : ""}</p>
        ) : null}
        {media.length ? (
          <p className="mb-1.5 flex flex-wrap gap-1.5">
            {media.map((m) => (
              <span key={m} className="rounded bg-canvas px-1.5 py-0.5 text-[12px] text-muted">
                {m}
              </span>
            ))}
          </p>
        ) : null}
        {post.text ? (
          <p className={`text-[15px] leading-[1.55] break-words whitespace-pre-wrap ${clamp ? "clamp-8" : ""}`}>{post.text}</p>
        ) : media.length ? null : (
          <p className="text-[14px] text-muted">No text in this post.</p>
        )}
        {links.length ? (
          <ul className="mt-2 space-y-0.5">
            {links.slice(0, 5).map((l) => (
              <li key={l.url} className="truncate text-[13px]">
                <a href={l.href!} target="_blank" rel="noopener noreferrer nofollow" className="text-signal hover:underline">
                  {l.label}
                </a>
              </li>
            ))}
            {links.length > 5 ? <li className="text-[13px] text-muted">and {links.length - 5} more links</li> : null}
          </ul>
        ) : null}
        <footer className="mt-2 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[12px] text-muted">
          <span className="num" title={post.views_text ? `Telegram shows “${post.views_text}”` : undefined}>
            {post.views !== null ? `${fmtCount(post.views, post.views_rounded)} views` : "no view count"}
          </span>
          {post.is_edited ? <span>edited</span> : null}
          <time dateTime={post.published_at ?? undefined} title={fmtDateTime(post.published_at)}>
            {timeAgo(post.published_at)}
          </time>
          <a href={post.post_url} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">
            Open in Telegram
          </a>
        </footer>
      </div>
    </article>
  );
}
