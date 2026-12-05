import "server-only";

import { schema, sql, t } from "./db";
import type { Channel, ChannelRow, FeedPost, Post, ScrapeRun } from "./types";

export const PAGE_SIZE = 50;
export const FEED_PAGE_SIZE = 30;

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string): string {
  const value = params[key];
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function int(value: string, fallback: number, min = 0): number {
  const n = Number.parseInt(value.replace(/[,\s_]/g, ""), 10);
  return Number.isFinite(n) && n >= min ? n : fallback;
}

/** "%text%" for ILIKE, with %, _ and \ in the search text matched literally. */
function likePattern(q: string): string | null {
  const clean = q.replace(/\s+/g, " ").trim().slice(0, 80);
  return clean ? `%${clean.replace(/[\\%_]/g, (c) => "\\" + c)}%` : null;
}

// ---------------------------------------------------------------------------
// Overview
// ---------------------------------------------------------------------------

export interface Overview {
  counts: Record<string, number>;
  total: number;
  processed: number;
  scrapedLast24h: number;
  postsStored: number | null;
  lastRun: ScrapeRun | null;
  largest: ChannelRow[];
  recent: ChannelRow[];
}

const ROW_COLUMNS =
  "id, username, channel_name, avatar_url, is_verified, channel_kind, subscribers, subscribers_rounded, photo_count, video_count, file_count, link_count, counts_rounded, latest_post_at, scrape_status, fetched_at";

export async function getOverview(): Promise<Overview> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const details = t("telegram_channel_details");
  const [summary, last24, posts, lastRun, largest, recent] = await Promise.all([
    sql<{ status: string; channels: number }>(`select * from ${t("tcd_status_summary")}()`),
    sql<{ n: number }>(`select count(*) as n from ${details} where fetched_at >= $1`, [since]),
    // a quick estimate, like before (exact counting of all posts is slow)
    sql<{ n: number | null }>(
      `select case when c.reltuples >= 0 then c.reltuples::bigint end as n from pg_class c where c.oid = to_regclass($1)`,
      [`${schema()}.telegram_channel_posts`],
    ),
    sql<ScrapeRun>(`select * from ${t("telegram_scrape_runs")} order by id desc limit 1`),
    sql<ChannelRow>(
      `select ${ROW_COLUMNS} from ${details} where scrape_status in ('ok', 'no_preview') order by subscribers desc nulls last limit 8`,
    ),
    sql<ChannelRow>(`select ${ROW_COLUMNS} from ${details} where fetched_at is not null order by fetched_at desc limit 8`),
  ]);

  const counts: Record<string, number> = {};
  for (const row of summary) counts[row.status] = Number(row.channels);
  const statuses = ["pending", "ok", "no_preview", "not_channel", "not_found", "failed", "not_queued_yet"];
  const total = statuses.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
  const processed = ["ok", "no_preview", "not_channel", "not_found"].reduce((sum, s) => sum + (counts[s] ?? 0), 0);

  return {
    counts,
    total,
    processed,
    scrapedLast24h: Number(last24[0]?.n ?? 0),
    postsStored: posts[0]?.n ?? null,
    lastRun: lastRun[0] ?? null,
    largest,
    recent,
  };
}

// ---------------------------------------------------------------------------
// Channels
// ---------------------------------------------------------------------------

export const CHANNEL_SORTS = {
  subs_desc: "Most subscribers",
  subs_asc: "Fewest subscribers",
  latest_post: "Most recent post",
  recent: "Recently checked",
  name: "Name A–Z",
} as const;

export const STATUS_FILTERS = {
  scraped: "Scraped (with data)",
  ok: "Public preview",
  no_preview: "No public preview",
  failed: "Failed",
  not_found: "Not found",
  not_channel: "Not a channel",
  pending: "Waiting",
  all: "All statuses",
} as const;

export interface ChannelFilters {
  q: string;
  status: keyof typeof STATUS_FILTERS;
  minSubs: number;
  maxSubs: number;
  activeDays: number;
  sort: keyof typeof CHANNEL_SORTS;
  page: number;
}

export function parseChannelFilters(params: Params): ChannelFilters {
  const status = one(params, "status");
  const sort = one(params, "sort");
  return {
    q: one(params, "q").slice(0, 80),
    status: (status in STATUS_FILTERS ? status : "scraped") as ChannelFilters["status"],
    minSubs: int(one(params, "min"), 0),
    maxSubs: int(one(params, "max"), 0),
    activeDays: int(one(params, "active"), 0),
    sort: (sort in CHANNEL_SORTS ? sort : "subs_desc") as ChannelFilters["sort"],
    page: int(one(params, "page"), 1, 1),
  };
}

/** WHERE and ORDER BY for the channel filters; values go in as $1, $2, … parameters. */
function channelFilterSql(f: ChannelFilters): { where: string; order: string; params: unknown[] } {
  const conds: string[] = [];
  const params: unknown[] = [];
  const add = (cond: string, value: unknown) => {
    params.push(value);
    conds.push(cond.replace("?", `$${params.length}`));
  };
  if (f.status === "scraped") conds.push("scrape_status in ('ok', 'no_preview')");
  else if (f.status !== "all") add("scrape_status = ?", f.status);
  if (f.minSubs > 0) add("subscribers >= ?", f.minSubs);
  if (f.maxSubs > 0) add("subscribers <= ?", f.maxSubs);
  if (f.activeDays > 0) add("latest_post_at >= ?", new Date(Date.now() - f.activeDays * 86400_000).toISOString());
  const pattern = likePattern(f.q);
  if (pattern) {
    params.push(pattern);
    const n = `$${params.length}`;
    conds.push(`(username ilike ${n} or channel_name ilike ${n} or description ilike ${n})`);
  }
  const order = {
    subs_asc: "subscribers asc nulls last",
    latest_post: "latest_post_at desc nulls last",
    recent: "fetched_at desc nulls last",
    name: "channel_name asc nulls last",
    subs_desc: "subscribers desc nulls last",
  }[f.sort] ?? "subscribers desc nulls last";
  return { where: conds.length ? `where ${conds.join(" and ")}` : "", order: `order by ${order}, id asc`, params };
}

export async function listChannels(f: ChannelFilters): Promise<{ rows: ChannelRow[]; total: number }> {
  const { where, order, params } = channelFilterSql(f);
  const from = (f.page - 1) * PAGE_SIZE;
  const details = t("telegram_channel_details");
  const [rows, count] = await Promise.all([
    sql<ChannelRow>(`select ${ROW_COLUMNS} from ${details} ${where} ${order} limit ${PAGE_SIZE} offset ${from}`, params),
    sql<{ n: number }>(`select count(*) as n from ${details} ${where}`, params),
  ]);
  return { rows, total: Number(count[0]?.n ?? 0) };
}

export const EXPORT_COLUMNS =
  "username, channel_name, telegram_url, subscribers, subscribers_rounded, photo_count, video_count, file_count, link_count, latest_post_at, channel_kind, has_preview, is_verified, scrape_status, fetched_at, description";

/** Up to `limit` rows for CSV export. */
export async function exportChannels(f: ChannelFilters, limit = 10_000): Promise<Record<string, unknown>[]> {
  const { where, order, params } = channelFilterSql(f);
  const max = Math.max(1, Math.min(Math.trunc(limit), 20_000));
  return sql(`select ${EXPORT_COLUMNS} from ${t("telegram_channel_details")} ${where} ${order} limit ${max}`, params);
}

export async function getChannel(id: number): Promise<{ channel: Channel | null; posts: Post[] }> {
  const [channel, posts] = await Promise.all([
    sql<Channel>(`select * from ${t("telegram_channel_details")} where id = $1`, [id]),
    sql<Post>(`select * from ${t("telegram_channel_posts")} where channel_detail_id = $1 order by post_id desc limit 20`, [id]),
  ]);
  return { channel: channel[0] ?? null, posts };
}

// ---------------------------------------------------------------------------
// Posts feed
// ---------------------------------------------------------------------------

export const POST_SORTS = { newest: "Newest first", views: "Most views" } as const;
export const MEDIA_FILTERS = {
  any: "Any media",
  text: "Text only",
  photo: "Photo",
  video: "Video",
  document: "Document",
  mixed: "Mixed",
  other: "Other (polls, stickers, voice)",
} as const;

export interface PostFilters {
  q: string;
  media: keyof typeof MEDIA_FILTERS;
  minViews: number;
  withLinks: boolean;
  sort: keyof typeof POST_SORTS;
  page: number;
}

export function parsePostFilters(params: Params): PostFilters {
  const media = one(params, "media");
  const sort = one(params, "sort");
  return {
    q: one(params, "q").slice(0, 80),
    media: (media in MEDIA_FILTERS ? media : "any") as PostFilters["media"],
    minViews: int(one(params, "views"), 0),
    withLinks: one(params, "links") === "1",
    sort: (sort in POST_SORTS ? sort : "newest") as PostFilters["sort"],
    page: int(one(params, "page"), 1, 1),
  };
}

const POST_COLUMNS =
  "p.channel_detail_id, p.post_id, p.post_url, p.text, p.published_at, p.is_edited, p.views, p.views_text, p.views_rounded, p.photo_count, p.video_count, p.document_count, p.has_other_media, p.links, p.media_type, p.is_forwarded, p.forwarded_from";

export async function listPosts(f: PostFilters): Promise<{ posts: FeedPost[]; total: number | null }> {
  const conds: string[] = [];
  const params: unknown[] = [];
  const add = (cond: string, value: unknown) => {
    params.push(value);
    conds.push(cond.replace("?", `$${params.length}`));
  };
  if (f.media !== "any") add("p.media_type = ?", f.media);
  if (f.minViews > 0) add("p.views >= ?", f.minViews);
  if (f.withLinks) conds.push("p.links::text not in ('{}', '[]')");
  const pattern = likePattern(f.q);
  if (pattern) add("p.text ilike ?", pattern);
  const where = conds.length ? `where ${conds.join(" and ")}` : "";
  const order = f.sort === "views" ? "p.views desc nulls last" : "p.published_at desc nulls last";
  const from = (f.page - 1) * FEED_PAGE_SIZE;
  const posts = t("telegram_channel_posts");
  const [rows, count] = await Promise.all([
    sql<FeedPost>(
      `select ${POST_COLUMNS},
              case when d.id is null then null
                   else json_build_object('id', d.id, 'username', d.username, 'channel_name', d.channel_name, 'avatar_url', d.avatar_url)
              end as channel
       from ${posts} p
       left join ${t("telegram_channel_details")} d on d.id = p.channel_detail_id
       ${where}
       order by ${order}, p.channel_detail_id, p.post_id
       limit ${FEED_PAGE_SIZE} offset ${from}`,
      params,
    ),
    sql<{ n: number }>(`select count(*) as n from ${posts} p ${where}`, params),
  ]);
  return { posts: rows, total: count[0]?.n ?? null };
}

// ---------------------------------------------------------------------------
// Charts (need the tcd_* chart functions; null when they aren't installed yet)
// ---------------------------------------------------------------------------

export interface ChartData {
  daily: { day: string; scraped: number; no_preview: number; other: number }[] | null;
  tiers: { tier: string; sort_order: number; channels: number }[] | null;
  media: { photos: number; videos: number; files: number; links: number; channels: number } | null;
}

function isMissingFunction(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null;
  return !!e && (e.code === "42883" || e.code === "PGRST202" || /function .* does not exist|could not find the function/i.test(e.message ?? ""));
}

/** Rows from a chart function, or null when that function isn't installed yet. */
async function chartRows<T>(text: string, params: unknown[] = []): Promise<T[] | null> {
  try {
    return await sql<T>(text, params);
  } catch (error) {
    if (isMissingFunction(error)) return null;
    throw error;
  }
}

export async function getCharts(): Promise<ChartData> {
  const [daily, tiers, media] = await Promise.all([
    chartRows<{ day: string; scraped: unknown; no_preview: unknown; other: unknown }>(`select * from ${t("tcd_daily_checked")}($1)`, [14]),
    chartRows<{ tier: string; sort_order: number; channels: unknown }>(`select * from ${t("tcd_size_tiers")}()`),
    chartRows<Record<string, unknown>>(`select * from ${t("tcd_media_totals")}()`),
  ]);
  const num = (v: unknown) => Number(v ?? 0);
  return {
    daily: daily ? daily.map((r) => ({ day: String(r.day), scraped: num(r.scraped), no_preview: num(r.no_preview), other: num(r.other) })) : null,
    tiers: tiers ? tiers.map((r) => ({ ...r, channels: num(r.channels) })) : null,
    media: media
      ? (() => {
          const r = media[0] ?? {};
          return { photos: num(r.photos), videos: num(r.videos), files: num(r.files), links: num(r.links), channels: num(r.channels) };
        })()
      : null,
  };
}
