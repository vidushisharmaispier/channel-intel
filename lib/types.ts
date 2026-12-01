export type ScrapeStatus = "pending" | "ok" | "no_preview" | "not_channel" | "not_found" | "failed";

export interface Channel {
  id: number;
  username: string;
  telegram_url: string;
  preview_url: string;
  channel_name: string | null;
  description: string | null;
  avatar_url: string | null;
  is_verified: boolean | null;
  channel_kind: "channel" | "group" | "user_or_bot" | null;
  has_preview: boolean | null;
  subscribers: number | null;
  subscribers_text: string | null;
  subscribers_rounded: boolean | null;
  photo_count: number | null;
  video_count: number | null;
  file_count: number | null;
  link_count: number | null;
  counts_rounded: boolean | null;
  counters_raw: Record<string, string> | null;
  total_posts: number | null;
  latest_post_id: number | null;
  latest_post_at: string | null;
  scrape_status: ScrapeStatus;
  last_error: string | null;
  http_status: number | null;
  attempts: number;
  last_attempt_at: string | null;
  last_success_at: string | null;
  next_attempt_at: string | null;
  fetched_at: string | null;
  created_at: string;
}

export type ChannelRow = Pick<
  Channel,
  | "id"
  | "username"
  | "channel_name"
  | "avatar_url"
  | "is_verified"
  | "channel_kind"
  | "subscribers"
  | "subscribers_rounded"
  | "photo_count"
  | "video_count"
  | "file_count"
  | "link_count"
  | "counts_rounded"
  | "latest_post_at"
  | "scrape_status"
  | "fetched_at"
>;

export type MediaType = "text" | "photo" | "video" | "document" | "mixed" | "other";

export interface Post {
  channel_detail_id: number;
  post_id: number;
  post_url: string;
  text: string | null;
  published_at: string | null;
  is_edited: boolean | null;
  views: number | null;
  views_text: string | null;
  views_rounded: boolean;
  photo_count: number;
  video_count: number;
  document_count: number;
  has_other_media: boolean;
  links: string[];
  media_type: MediaType;
  is_forwarded: boolean;
  forwarded_from: string | null;
}

export interface FeedPost extends Post {
  channel: Pick<Channel, "id" | "username" | "channel_name" | "avatar_url"> | null;
}

export interface ScrapeRun {
  id: number;
  worker: string;
  started_at: string;
  finished_at: string | null;
  claimed: number;
  ok: number;
  no_preview: number;
  not_channel: number;
  not_found: number;
  failed: number;
  stop_reason: string | null;
}
