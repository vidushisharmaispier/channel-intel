import type { Metadata } from "next";
import Link from "next/link";
import { ChannelTable } from "@/components/channel-table";
import { ErrorPanel } from "@/components/error-panel";
import { Field, FilterActions, Select, TextInput } from "@/components/filter-bar";
import { MediaLegend } from "@/components/media-mix";
import { Pager, pageHref } from "@/components/pager";
import { PageHeader } from "@/components/ui";
import { fmtInt } from "@/lib/format";
import { TIERS } from "@/lib/insights";
import { CHANNEL_SORTS, listChannels, PAGE_SIZE, parseChannelFilters, STATUS_FILTERS } from "@/lib/queries";
import type { ChannelRow } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Channels" };

const ACTIVE = { "0": "Any time", "1": "Last 24 hours", "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" };

type Params = Record<string, string | string[] | undefined>;

function withParams(params: Params, changes: Record<string, string | null>): string {
  const next: Params = { ...params, page: undefined };
  for (const [k, v] of Object.entries(changes)) next[k] = v ?? undefined;
  return pageHref("/channels", next, 1);
}

export default async function ChannelsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const f = parseChannelFilters(params);

  let result: { rows: ChannelRow[]; total: number } | null = null;
  let error: unknown = null;
  try {
    result = await listChannels(f);
  } catch (e) {
    error = e;
  }

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] whitespace-nowrap ${
      active ? "glow-pill border-transparent text-white" : "border-line bg-surface text-ink hover:border-signal hover:text-signal"
    }`;
  const allSizes = !f.minSubs && !f.maxSubs;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Channels"
        subtitle={result ? `${fmtInt(result.total)} channels match` : undefined}
        action={
          <a href={pageHref("/api/export/channels", params, 1)} className="rounded-lg border border-line bg-surface px-4 py-2 text-[14px] hover:border-signal hover:text-signal" title="Downloads up to 10,000 rows with the current filters">
            Export CSV
          </a>
        }
      />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1" aria-label="Channel size">
        <Link href={withParams(params, { min: null, max: null })} className={chip(allSizes)}>
          All sizes
        </Link>
        {TIERS.map((t) => {
          const active = f.minSubs === t.min && f.maxSubs === t.max && !allSizes;
          return (
            <Link key={t.key} href={withParams(params, { min: t.min ? String(t.min) : null, max: t.max ? String(t.max) : null })} className={chip(active)}>
              <span aria-hidden className={`h-2 w-2 rounded-full ${t.cls} ${active ? "ring-2 ring-white/60" : ""}`} />
              {t.label}
            </Link>
          );
        })}
      </div>

      <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
        <Field label="Search name, username or description" grow>
          <TextInput type="search" name="q" defaultValue={f.q} placeholder="e.g. crypto, noticias, @username" />
        </Field>
        <Field label="Status">
          <Select name="status" defaultValue={f.status} options={STATUS_FILTERS} />
        </Field>
        <Field label="Subscribers from">
          <TextInput name="min" inputMode="numeric" defaultValue={f.minSubs || ""} placeholder="0" className="w-28" />
        </Field>
        <Field label="to">
          <TextInput name="max" inputMode="numeric" defaultValue={f.maxSubs || ""} placeholder="any" className="w-28" />
        </Field>
        <Field label="Posted in">
          <Select name="active" defaultValue={String(f.activeDays)} options={ACTIVE} />
        </Field>
        <Field label="Sort by">
          <Select name="sort" defaultValue={f.sort} options={CHANNEL_SORTS} />
        </Field>
        <FilterActions resetHref="/channels" />
      </form>

      <div className="mt-5 mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-muted">Click a channel to see its details and latest posts.</p>
        <MediaLegend />
      </div>

      {error ? (
        <ErrorPanel error={error} />
      ) : result && result.rows.length ? (
        <>
          <ChannelTable rows={result.rows} />
          <Pager base="/channels" params={params} page={f.page} pageSize={PAGE_SIZE} total={result.total} shown={result.rows.length} />
        </>
      ) : (
        <div className="card px-6 py-12 text-center">
          <p className="font-medium">No channels match these filters</p>
          <p className="mt-1 text-[14px] text-muted">Try a shorter search, pick All sizes, or set Status to All statuses.</p>
          <Link href="/channels" className="mt-4 inline-block text-[14px] text-signal hover:underline">
            Clear all filters
          </Link>
        </div>
      )}
    </div>
  );
}
