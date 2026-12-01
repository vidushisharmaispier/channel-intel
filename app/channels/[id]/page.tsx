import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { ColumnChart, SegmentBar, type Column } from "@/components/charts";
import { TierBadge } from "@/components/channel-table";
import { ErrorPanel } from "@/components/error-panel";
import { MEDIA } from "@/components/media-mix";
import { PostBubble } from "@/components/post-bubble";
import { ActivityLabel, StatusIcon } from "@/components/status";
import { Card, CardIcon, ICON, StatTile } from "@/components/ui";
import { fmtCount, fmtDateTime, fmtInt, fmtShort, STATUS_HINT, STATUS_LABEL, timeAgo } from "@/lib/format";
import { activityOf, channelGradient, channelGradientDark, postStats } from "@/lib/insights";
import { getChannel } from "@/lib/queries";
import type { Channel, Post } from "@/lib/types";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Channel ${id}` };
}

const KIND: Record<string, string> = { channel: "Channel", group: "Group", user_or_bot: "User or bot" };

function shortDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }) : "";
}

export default async function ChannelPage({ params }: Props) {
  const { id } = await params;
  const numericId = Number.parseInt(id, 10);
  if (!Number.isFinite(numericId)) notFound();

  let data: { channel: Channel | null; posts: Post[] };
  try {
    data = await getChannel(numericId);
  } catch (error) {
    return <ErrorPanel error={error} />;
  }
  const { channel: c, posts } = data;
  if (!c) notFound();

  const name = c.channel_name || `@${c.username}`;
  const stats = postStats(posts, c.subscribers);
  const activity = activityOf(c.latest_post_at);

  const viewColumns: Column[] = posts
    .filter((p) => p.views !== null && p.published_at)
    .sort((a, b) => a.post_id - b.post_id)
    .map((p) => ({
      key: String(p.post_id),
      label: shortDate(p.published_at),
      value: p.views ?? 0,
      tooltip: `${shortDate(p.published_at)}, post ${p.post_id}: ${fmtCount(p.views, p.views_rounded)} views`,
    }));

  const mediaParts = MEDIA.map((m) => ({
    key: m.key,
    label: m.label,
    value: ({ photo: c.photo_count, video: c.video_count, file: c.file_count, link: c.link_count } as const)[m.key] ?? 0,
    cls: m.cls,
  }));
  const hasMedia = mediaParts.some((m) => m.value > 0);

  const facts: [string, React.ReactNode][] = [
    ["Username", <a key="u" href={`https://t.me/${c.username}`} target="_blank" rel="noopener noreferrer" className="text-signal hover:underline">@{c.username}</a>],
    ["Type", KIND[c.channel_kind ?? ""] ?? "–"],
    ["Public preview", c.has_preview === null ? "–" : c.has_preview ? "Yes" : "No"],
    ["Subscribers as shown", c.subscribers_text ?? "–"],
    ["Newest post ID", <span key="pid" className="num" title="An upper limit, not a post count: deleted posts also use IDs.">{fmtInt(c.latest_post_id)}</span>],
    ["Last checked", <span key="lc" title={fmtDateTime(c.fetched_at)}>{timeAgo(c.fetched_at)}</span>],
    ["Next check", <span key="nc" title={fmtDateTime(c.next_attempt_at)}>{timeAgo(c.next_attempt_at)}</span>],
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <Link href="/channels" className="text-[14px] text-signal hover:underline">
        All channels
      </Link>

      <header
        className="channel-hero relative mt-3 overflow-hidden rounded-2xl px-6 py-7 text-white md:px-8 md:py-9 dark:border dark:border-white/10"
        style={{ "--hero-light": channelGradient(c.username), "--hero-dark": channelGradientDark(c.username) } as React.CSSProperties}
      >
        <span aria-hidden className="absolute -top-24 -right-16 h-72 w-72 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -bottom-28 right-40 h-56 w-56 rounded-full bg-white/5" />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="rounded-full ring-4 ring-white/25 dark:ring-white/15">
            <Avatar src={c.avatar_url} name={name} size={84} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[28px] leading-tight font-semibold tracking-tight break-words md:text-[34px]">
              {name}
              {c.is_verified ? <span className="ml-2 align-middle text-[18px]" title="Verified">✓</span> : null}
            </h1>
            <p className="mt-1 text-[15px] text-white/80">@{c.username}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[13px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1" title={STATUS_HINT[c.scrape_status]}>
                <StatusIcon status={c.scrape_status} size={14} />
                {STATUS_LABEL[c.scrape_status]}
              </span>
              <span className="rounded-full bg-white/15 px-2.5 py-1">{KIND[c.channel_kind ?? ""] ?? "Channel"}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-1">{activity.label}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href={`https://t.me/${c.username}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-white px-4 py-2 text-[14px] font-medium text-[#111a2b] hover:bg-white/90 dark:bg-gradient-to-r dark:from-[#2f7cf6] dark:to-[#7c3aed] dark:text-white">
              Open in Telegram
            </a>
            {c.has_preview ? (
              <a href={`https://t.me/s/${c.username}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-white/40 px-4 py-2 text-[14px] text-white hover:bg-white/10 dark:border-white/20 dark:bg-white/5">
                Public page
              </a>
            ) : null}
          </div>
        </div>
      </header>

      {c.scrape_status === "failed" || c.last_error ? (
        <p role="alert" className="mt-4 rounded-xl border border-bad/30 bg-surface px-4 py-3 text-[14px]">
          <span className="font-medium text-bad">Last check failed: </span>
          {c.last_error ?? STATUS_HINT.failed} It&apos;s retried automatically ({fmtInt(c.attempts)} failed in a row).
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile label="Subscribers" value={fmtCount(c.subscribers, c.subscribers_rounded)} accent="blue">
          <div className="mt-2.5">
            <TierBadge subscribers={c.subscribers} onColor />
          </div>
        </StatTile>
        <StatTile label="Average views" value={stats.avgViews !== null ? fmtShort(Math.round(stats.avgViews)) : "–"} note={stats.sample ? `per post, last ${stats.sample} posts` : "no posts saved"} accent="violet" />
        <StatTile
          label="View rate"
          value={stats.viewRate !== null ? `${(stats.viewRate * 100).toFixed(stats.viewRate < 0.1 ? 1 : 0)}%` : "–"}
          note="average views ÷ subscribers"
          accent="aqua"
        />
        <StatTile label="Posts per week" value={stats.perWeek !== null ? (stats.perWeek >= 10 ? fmtInt(Math.round(stats.perWeek)) : stats.perWeek.toFixed(1)) : "–"} note={stats.sample >= 2 ? `from the last ${stats.sample} posts` : "needs 2+ posts"} accent="orange" />
        <StatTile label="Last post" value={timeAgo(c.latest_post_at)} accent="violet">
          <div className="mt-2.5">
            <ActivityLabel activity={activity} />
          </div>
        </StatTile>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <Card icon={<CardIcon tone="blue" d={ICON.info} />} title="About">
            {c.description ? (
              <p className="text-[15px] leading-[1.65] break-words whitespace-pre-wrap">{c.description}</p>
            ) : (
              <p className="text-[14px] text-muted">This channel has no description.</p>
            )}
          </Card>
          <Card icon={<CardIcon tone="orange" d={ICON.media} />} title="Content mix" subtitle={c.counts_rounded ? "All-time totals, rounded by Telegram" : "All-time totals from Telegram"}>
            {hasMedia ? <SegmentBar parts={mediaParts} height={12} /> : <p className="text-[14px] text-muted">Telegram doesn&apos;t show media counts for this channel.</p>}
          </Card>
          <Card icon={<CardIcon tone="aqua" d={ICON.text} />} title="Details">
            <dl className="-my-2 divide-y divide-line text-[14px]">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right break-all">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-2">
          <Card icon={<CardIcon tone="violet" d={ICON.eye} />} title="Views on the latest posts" subtitle="Oldest to newest; the dashed line is the average">
            {viewColumns.length >= 2 ? (
              <ColumnChart
                data={viewColumns}
                height={230}
                ariaLabel="Views on the latest posts"
                reference={stats.avgViews !== null ? { value: stats.avgViews, label: `avg ${fmtShort(Math.round(stats.avgViews))}` } : undefined}
              />
            ) : (
              <p className="text-[14px] text-muted">Not enough posts with view counts to draw this chart.</p>
            )}
          </Card>

          <Card icon={<CardIcon tone="green" d={ICON.chat} />} title="Latest posts" subtitle={posts.length ? `${posts.length} most recent public posts` : undefined}>
            {posts.length ? (
              <div className="chat-wall -mx-2 space-y-4 rounded-xl p-4 sm:mx-0 sm:p-6">
                {posts.map((p) => (
                  <PostBubble key={p.post_id} post={p} />
                ))}
              </div>
            ) : (
              <p className="text-[14px] text-muted">
                {c.scrape_status === "no_preview"
                  ? "This channel's public preview is turned off, so its posts can't be read without Telegram."
                  : c.scrape_status === "pending"
                    ? "Not checked yet. Posts appear after the scraper reaches this channel."
                    : "No posts saved for this channel."}
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
