import "server-only";

import { db } from "./supabase";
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

/** Text that is safe inside a PostgREST or() filter: no commas, brackets, quotes, wildcards. */
function searchPattern(q: string): string | null {
  const clean = q.replace(/[,()"'\\*%:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return clean ? `"%${clean}%"` : null;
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
  const [summary, last24, posts, lastRun, largest, recent] = await Promise.all([
    db().rpc("tcd_status_summary"),
    db().from("telegram_channel_details").select("id", { count: "exact", head: true }).gte("fetched_at", since),
    db().from("telegram_channel_posts").select("post_id", { count: "estimated", head: true }),
    db().from("telegram_scrape_runs").select("*").order("id", { ascending: false }).limit(1),
    db()
      .from("telegram_channel_details")
      .select(ROW_COLUMNS)
      .in("scrape_status", ["ok", "no_preview"])
      .order("subscribers", { ascending: false, nullsFirst: false })
      .limit(8),
    db()
      .from("telegram_channel_details")
      .select(ROW_COLUMNS)
      .not("fetched_at", "is", null)
      .order("fetched_at", { ascending: false })
      .limit(8),
  ]);

  for (const res of [summary, last24, posts, lastRun, largest, recent]) {
    if (res.error) throw res.error;
  }

  const counts: Record<string, number> = {};
  for (const row of (summary.data ?? []) as { status: string; channels: number }[]) {
    counts[row.status] = Number(row.channels);
  }
  const statuses = ["pending", "ok", "no_preview", "not_channel", "not_found", "failed", "not_queued_yet"];
  const total = statuses.reduce((sum, s) => sum + (counts[s] ?? 0), 0);
  const processed = ["ok", "no_preview", "not_channel", "not_found"].reduce((sum, s) => sum + (counts[s] ?? 0), 0);

  return {
    counts,
    total,
    processed,
    scrapedLast24h: last24.count ?? 0,
    postsStored: posts.count ?? null,
    lastRun: ((lastRun.data ?? [])[0] as ScrapeRun | undefined) ?? null,
    largest: (largest.data ?? []) as ChannelRow[],
    recent: (recent.data ?? []) as ChannelRow[],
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

// The query builder's generic types get very deep; a loose type keeps this readable.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Query = any;

function applyChannelFilters(query: Query, f: ChannelFilters): Query {
  if (f.status === "scraped") query = query.in("scrape_status", ["ok", "no_preview"]);
  else if (f.status !== "all") query = query.eq("scrape_status", f.status);
  if (f.minSubs > 0) query = query.gte("subscribers", f.minSubs);
  if (f.maxSubs > 0) query = query.lte("subscribers", f.maxSubs);
  if (f.activeDays > 0) {
    query = query.gte("latest_post_at", new Date(Date.now() - f.activeDays * 86400_000).toISOString());
  }
  const pattern = searchPattern(f.q);
  if (pattern) {
    query = query.or(`username.ilike.${pattern},channel_name.ilike.${pattern},description.ilike.${pattern}`);
  }
  switch (f.sort) {
    case "subs_asc":
      query = query.order("subscribers", { ascending: true, nullsFirst: false });
      break;
    case "latest_post":
      query = query.order("latest_post_at", { ascending: false, nullsFirst: false });
      break;
    case "recent":
      query = query.order("fetched_at", { ascending: false, nullsFirst: false });
      break;
    case "name":
      query = query.order("channel_name", { ascending: true, nullsFirst: false });
      break;
    default:
      query = query.order("subscribers", { ascending: false, nullsFirst: false });
  }
  return query.order("id", { ascending: true });
}

export async function listChannels(f: ChannelFilters): Promise<{ rows: ChannelRow[]; total: number }> {
  const from = (f.page - 1) * PAGE_SIZE;
  const query = applyChannelFilters(
    db().from("telegram_channel_details").select(ROW_COLUMNS, { count: "exact" }),
    f,
  ).range(from, from + PAGE_SIZE - 1);
  const { data, count, error } = await query;
  if (error) throw error;
  return { rows: (data ?? []) as ChannelRow[], total: count ?? 0 };
}

export const EXPORT_COLUMNS =
  "username, channel_name, telegram_url, subscribers, subscribers_rounded, photo_count, video_count, file_count, link_count, latest_post_at, channel_kind, has_preview, is_verified, scrape_status, fetched_at, description";

/** Up to `limit` rows for CSV export, fetched 1,000 at a time (Supabase's per-request cap). */
export async function exportChannels(f: ChannelFilters, limit = 10_000): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < limit; from += 1000) {
    const { data, error } = await applyChannelFilters(
      db().from("telegram_channel_details").select(EXPORT_COLUMNS),
      f,
    ).range(from, Math.min(from + 999, limit - 1));
    if (error) throw error;
    rows.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

export async function getChannel(id: number): Promise<{ channel: Channel | null; posts: Post[] }> {
  const [channel, posts] = await Promise.all([
    db().from("telegram_channel_details").select("*").eq("id", id).maybeSingle(),
    db()
      .from("telegram_channel_posts")
      .select("*")
      .eq("channel_detail_id", id)
      .order("post_id", { ascending: false })
      .limit(20),
  ]);
  if (channel.error) throw channel.error;
  if (posts.error) throw posts.error;
  return { channel: (channel.data as Channel | null) ?? null, posts: (posts.data ?? []) as Post[] };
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

export async function listPosts(f: PostFilters): Promise<{ posts: FeedPost[]; total: number | null }> {
  let query: Query = db()
    .from("telegram_channel_posts")
    .select(
      "channel_detail_id, post_id, post_url, text, published_at, is_edited, views, views_text, views_rounded, photo_count, video_count, document_count, has_other_media, links, media_type, is_forwarded, forwarded_from, channel:telegram_channel_details(id, username, channel_name, avatar_url)",
      { count: "estimated" },
    );
  if (f.media !== "any") query = query.eq("media_type", f.media);
  if (f.minViews > 0) query = query.gte("views", f.minViews);
  if (f.withLinks) query = query.neq("links", "{}");
  const clean = f.q.replace(/[%*\\]/g, " ").trim();
  if (clean) query = query.ilike("text", `%${clean}%`);
  query =
    f.sort === "views"
      ? query.order("views", { ascending: false, nullsFirst: false })
      : query.order("published_at", { ascending: false, nullsFirst: false });
  const from = (f.page - 1) * FEED_PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + FEED_PAGE_SIZE - 1);
  if (error) throw error;
  return { posts: (data ?? []) as FeedPost[], total: count ?? null };
}

// ---------------------------------------------------------------------------
// Charts (need sql/003_dashboard_charts.sql; null when it hasn't been run yet)
// ---------------------------------------------------------------------------

export interface ChartData {
  daily: { day: string; scraped: number; no_preview: number; other: number }[] | null;
  tiers: { tier: string; sort_order: number; channels: number }[] | null;
  media: { photos: number; videos: number; files: number; links: number; channels: number } | null;
}

function isMissingFunction(error: { code?: string; message?: string } | null): boolean {
  return !!error && (error.code === "PGRST202" || error.code === "42883" || /could not find the function/i.test(error.message ?? ""));
}

export async function getCharts(): Promise<ChartData> {
  const [daily, tiers, media] = await Promise.all([
    db().rpc("tcd_daily_checked", { p_days: 14 }),
    db().rpc("tcd_size_tiers"),
    db().rpc("tcd_media_totals"),
  ]);
  for (const res of [daily, tiers, media]) {
    if (res.error && !isMissingFunction(res.error)) throw res.error;
  }
  const num = (v: unknown) => Number(v ?? 0);
  return {
    daily: daily.error
      ? null
      : (daily.data as { day: string; scraped: unknown; no_preview: unknown; other: unknown }[]).map((r) => ({
          day: r.day,
          scraped: num(r.scraped),
          no_preview: num(r.no_preview),
          other: num(r.other),
        })),
    tiers: tiers.error
      ? null
      : (tiers.data as { tier: string; sort_order: number; channels: unknown }[]).map((r) => ({ ...r, channels: num(r.channels) })),
    media: media.error
      ? null
      : (() => {
          const r = ((media.data as Record<string, unknown>[]) ?? [])[0] ?? {};
          return { photos: num(r.photos), videos: num(r.videos), files: num(r.files), links: num(r.links), channels: num(r.channels) };
        })(),
  };
}
