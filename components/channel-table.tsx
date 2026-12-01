import Link from "next/link";
import { Avatar } from "./avatar";
import { MediaMix } from "./media-mix";
import { ActivityLabel, StatusLabel } from "./status";
import { fmtCount, fmtDateTime, timeAgo } from "@/lib/format";
import { activityOf, tierOf } from "@/lib/insights";
import type { ChannelRow } from "@/lib/types";

export function TierBadge({ subscribers, onColor = false }: { subscribers: number | null; onColor?: boolean }) {
  const tier = tierOf(subscribers);
  if (!tier) return <span className="text-[13px] opacity-70">–</span>;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[12px] whitespace-nowrap ${
        onColor ? "border-white/30 bg-white/20 text-white" : "border-[#d9def8] bg-[#f1f3ff] text-ink dark:border-line dark:bg-white/[0.05]"
      }`}
    >
      <span aria-hidden className={`h-2 w-2 rounded-full ${tier.cls}`} />
      {tier.label}
    </span>
  );
}

function ChannelCell({ c, size }: { c: ChannelRow; size: number }) {
  const name = c.channel_name || `@${c.username}`;
  return (
    <Link href={`/channels/${c.id}`} className="group flex items-center gap-3 rounded-md">
      <Avatar src={c.avatar_url} name={name} size={size} />
      <span className="min-w-0">
        <span className="block truncate font-medium group-hover:text-signal">
          {name}
          {c.is_verified ? <span className="ml-1 text-signal" title="Verified">✓</span> : null}
        </span>
        <span className="block truncate text-[13px] text-muted">@{c.username}</span>
      </span>
    </Link>
  );
}

/** Small list for the overview cards. */
export function ChannelList({ rows, ranked = false, metric = "subscribers" }: { rows: ChannelRow[]; ranked?: boolean; metric?: "subscribers" | "checked" }) {
  return (
    <ol className="divide-y divide-line">
      {rows.map((c, i) => (
        <li key={c.id} className="flex items-center gap-3 py-2.5">
          {ranked ? <span className="num w-5 flex-none text-[13px] text-muted">{i + 1}</span> : null}
          <div className="min-w-0 flex-1">
            <ChannelCell c={c} size={34} />
          </div>
          <div className="flex-none text-right">
            <p className="num text-[14px] font-medium">{fmtCount(c.subscribers, c.subscribers_rounded)}</p>
            <p className="text-[12px] text-muted">
              {metric === "checked" ? <span title={fmtDateTime(c.fetched_at)}>{timeAgo(c.fetched_at)}</span> : "subscribers"}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ChannelTable({ rows }: { rows: ChannelRow[] }) {
  const th = "px-3 py-3 text-[12px] font-medium text-muted";
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[920px] border-collapse text-left text-[14px]">
        <thead className="bg-gradient-to-r from-[#eef0ff] to-[#e9f6ff] dark:from-[#1a2350] dark:to-[#132a48]">
          <tr className="border-b border-line">
            <th scope="col" className={`${th} pl-5`}>Channel</th>
            <th scope="col" className={th}>Size</th>
            <th scope="col" className={`${th} text-right`}>Subscribers</th>
            <th scope="col" className={th}>Content mix</th>
            <th scope="col" className={th}>Activity</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={`${th} pr-5`}>Checked</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id} className="border-b border-line/70 last:border-0 hover:bg-[#f3f1ff] dark:hover:bg-white/[0.04]">
              <td className="max-w-[320px] py-3 pr-3 pl-5">
                <ChannelCell c={c} size={38} />
              </td>
              <td className="px-3 py-3">
                <TierBadge subscribers={c.subscribers} />
              </td>
              <td className="num px-3 py-3 text-right font-medium whitespace-nowrap">{fmtCount(c.subscribers, c.subscribers_rounded)}</td>
              <td className="px-3 py-3">
                <MediaMix counts={{ photo: c.photo_count, video: c.video_count, file: c.file_count, link: c.link_count }} rounded={c.counts_rounded} />
              </td>
              <td className="px-3 py-3" title={fmtDateTime(c.latest_post_at)}>
                <ActivityLabel activity={activityOf(c.latest_post_at)} />
              </td>
              <td className="px-3 py-3">
                <StatusLabel status={c.scrape_status} />
              </td>
              <td className="py-3 pr-5 pl-3 whitespace-nowrap text-muted" title={fmtDateTime(c.fetched_at)}>
                {timeAgo(c.fetched_at)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
