import Link from "next/link";
import { ColumnChart, BarList, SegmentBar, type Column } from "@/components/charts";
import { ChannelList } from "@/components/channel-table";
import { ErrorPanel } from "@/components/error-panel";
import { MEDIA } from "@/components/media-mix";
import { StatusIcon } from "@/components/status";
import { Card, CardIcon, ICON, SetupNote, StatTile } from "@/components/ui";
import { fmtInt, fmtShort, STATUS_LABEL, timeAgo } from "@/lib/format";
import { TIERS } from "@/lib/insights";
import { getCharts, getOverview, type ChartData, type Overview } from "@/lib/queries";

export const dynamic = "force-dynamic";

const STATUS_PARTS = [
  { key: "ok", cls: "bg-good" },
  { key: "no_preview", cls: "bg-warn" },
  { key: "failed", cls: "bg-bad" },
  { key: "not_channel", cls: "bg-muted/60" },
  { key: "not_found", cls: "bg-muted/40" },
  { key: "pending", cls: "bg-signal/45" },
  { key: "not_queued_yet", cls: "bg-line" },
] as const;

function shortDay(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function eta(o: Overview): string {
  const remaining = o.total - o.processed;
  if (remaining <= 0) return "All channels checked";
  if (!o.scrapedLast24h) return "Scraper idle in the last 24 h";
  const days = Math.ceil(remaining / o.scrapedLast24h);
  return `About ${days === 1 ? "1 day" : `${fmtInt(days)} days`} to finish`;
}

export default async function OverviewPage() {
  let o: Overview;
  let charts: ChartData;
  try {
    [o, charts] = await Promise.all([getOverview(), getCharts()]);
  } catch (error) {
    return <ErrorPanel error={error} />;
  }

  const pct = o.total ? (o.processed / o.total) * 100 : 0;
  const run = o.lastRun;

  const daily: Column[] | null = charts.daily
    ? charts.daily.map((d) => {
        const total = d.scraped + d.no_preview + d.other;
        return {
          key: d.day,
          label: shortDay(d.day),
          value: total,
          tooltip: `${shortDay(d.day)}: ${fmtInt(total)} checked (${fmtInt(d.scraped)} with posts)`,
          cls: "bg-gradient-to-t from-[#1b64be] to-[#519ced] dark:from-[#2370cd] dark:to-[#6aabf1] dark:shadow-[0_0_14px_-2px_rgba(51,140,237,0.55)]",
        };
      })
    : null;

  const tierColumns: Column[] | null = charts.tiers
    ? charts.tiers.map((t, i) => ({
        key: t.tier,
        label: t.tier,
        value: t.channels,
        cls: TIERS[i]?.cls,
        tooltip: `${t.tier} subscribers: ${fmtInt(t.channels)} channels`,
      }))
    : null;

  return (
    <div className="mx-auto max-w-7xl">
      <section className="hero-overview relative overflow-hidden rounded-3xl px-6 py-8 text-white shadow-[0_18px_40px_-20px_rgba(42,31,134,0.8)] md:px-10 md:py-10">
        <span aria-hidden className="absolute -top-20 -right-10 h-64 w-64 rounded-full border border-white/15" />
        <span aria-hidden className="absolute -top-8 right-24 h-40 w-40 rounded-full border border-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="text-[14px] text-white/80 dark:text-muted">
              {run
                ? `Scraper on ${run.worker}: ${run.finished_at ? `last run stopped ${timeAgo(run.finished_at)}` : `running since ${timeAgo(run.started_at)}`}`
                : "No scraper runs recorded yet"}
            </p>
            <h1 className="hero-number num mt-2 text-[32px] leading-tight font-semibold tracking-tight md:text-[44px]">
              {fmtInt(o.processed)} <span className="text-white/70">of</span> {fmtInt(o.total)}
            </h1>
            <p className="mt-1 text-[17px] text-white/90 dark:text-ink/85">channels checked so far</p>
          </div>
          <Link href="/channels" className="rounded-xl bg-white px-5 py-2.5 text-[14px] font-semibold text-[#2a1f86] shadow-lg hover:bg-white/90 dark:bg-gradient-to-r dark:from-[#2f7cf6] dark:to-[#7c3aed] dark:text-white dark:shadow-[0_8px_20px_-8px_rgba(124,58,237,0.9)]">
            Browse channels
          </Link>
        </div>
        <div className="relative mt-6 h-2.5 overflow-hidden rounded-full bg-white/20 dark:bg-white/10" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Channels checked">
          <span className="block h-full rounded-full bg-gradient-to-r from-[#a5f3fc] to-white dark:from-[#3b82f6] dark:via-[#8b5cf6] dark:to-[#22d3ee] dark:shadow-[0_0_14px_rgba(139,92,246,0.8)]" style={{ width: `${pct}%` }} />
        </div>
        <p className="relative mt-3 text-[14px] text-white/85 dark:text-muted">
          {pct.toFixed(1)}% done. {eta(o)}.
        </p>
      </section>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Scraped with posts" value={fmtInt(o.counts.ok ?? 0)} note={`${fmtInt(o.counts.no_preview ?? 0)} more without a public preview`} accent="blue" />
        <StatTile label="Posts stored" value={o.postsStored !== null ? fmtShort(o.postsStored) : "–"} note="Latest 10 per channel" accent="violet" />
        <StatTile label="Checked in last 24 h" value={fmtInt(o.scrapedLast24h)} note={`${fmtInt(o.counts.pending ?? 0)} waiting in the queue`} accent="aqua" />
        <StatTile label="Failed checks" value={fmtInt(o.counts.failed ?? 0)} note="Retried automatically" accent="orange" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card icon={<CardIcon tone="blue" d={ICON.bars} />} title="Channels checked per day" subtitle="Last 14 days, by each channel's latest check" className="xl:col-span-3">
          {daily ? <ColumnChart data={daily} height={220} labelEvery={2} ariaLabel="Channels checked per day, last 14 days" /> : <SetupNote file="sql/003_dashboard_charts.sql" />}
        </Card>
        <Card icon={<CardIcon tone="green" d={ICON.pie} />} title="Where every channel stands" subtitle={`${fmtInt(o.total)} channels in total`} className="xl:col-span-2">
          <SegmentBar
            parts={STATUS_PARTS.map((s) => ({
              key: s.key,
              label: STATUS_LABEL[s.key],
              value: o.counts[s.key] ?? 0,
              cls: s.cls,
              icon: s.key === "not_queued_yet" ? undefined : <StatusIcon status={s.key} size={14} />,
              href: s.key === "not_queued_yet" ? undefined : `/channels?status=${s.key}`,
            }))}
          />
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card icon={<CardIcon tone="violet" d={ICON.people} />} title="Channel size" subtitle="Scraped channels by subscriber count">
          {tierColumns ? <ColumnChart data={tierColumns} height={220} showValues ariaLabel="Scraped channels by subscriber tier" /> : <SetupNote file="sql/003_dashboard_charts.sql" />}
        </Card>
        <Card icon={<CardIcon tone="orange" d={ICON.media} />} title="What channels post" subtitle={charts.media ? `Totals across ${fmtInt(charts.media.channels)} channels, as Telegram counts them` : undefined}>
          {charts.media ? (
            <BarList
              rows={MEDIA.map((m) => ({
                key: m.key,
                label: m.label,
                value: charts.media![({ photo: "photos", video: "videos", file: "files", link: "links" } as const)[m.key]],
                cls: m.cls,
              }))}
            />
          ) : (
            <SetupNote file="sql/003_dashboard_charts.sql" />
          )}
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card icon={<CardIcon tone="violet" d={ICON.trophy} />} title="Largest channels" action={<Link href="/channels?min=100000" className="text-[13px] text-signal hover:underline">See 100K+ channels</Link>}>
          {o.largest.length ? <ChannelList rows={o.largest} ranked /> : <Empty />}
        </Card>
        <Card icon={<CardIcon tone="aqua" d={ICON.clock} />} title="Recently checked" action={<Link href="/channels?sort=recent&status=all" className="text-[13px] text-signal hover:underline">See all</Link>}>
          {o.recent.length ? <ChannelList rows={o.recent} metric="checked" /> : <Empty />}
        </Card>
      </div>
    </div>
  );
}

function Empty() {
  return <p className="py-6 text-center text-[14px] text-muted">No channels scraped yet. They appear here as the scraper works.</p>;
}
