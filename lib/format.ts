import type { ScrapeStatus } from "./types";

const nf = new Intl.NumberFormat("en-US");

export function fmtInt(n: number | null | undefined): string {
  return n === null || n === undefined ? "–" : nf.format(n);
}

/** Rounded values (from "15.9K" on Telegram's page) get an "≈". */
export function fmtCount(n: number | null | undefined, rounded?: boolean | null): string {
  if (n === null || n === undefined) return "–";
  return (rounded ? "≈" : "") + nf.format(n);
}

/** 1234567 -> 1.2M, for tight spaces. */
export function fmtShort(n: number | null | undefined): string {
  if (n === null || n === undefined) return "–";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  if (n >= 1_000) return `${(n / 1000).toFixed(1)}K`;
  return String(n);
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return "–";
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 0) {
    const ahead = -seconds;
    if (ahead < 3600) return `in ${Math.max(1, Math.round(ahead / 60))} min`;
    if (ahead < 86400) return `in ${Math.round(ahead / 3600)} h`;
    return `in ${plural(Math.round(ahead / 86400), "day")}`;
  }
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.round(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} h ago`;
  if (seconds < 86400 * 30) return plural(Math.round(seconds / 86400), "day") + " ago";
  if (seconds < 86400 * 365) return plural(Math.round(seconds / (86400 * 30)), "month") + " ago";
  return `${(seconds / (86400 * 365)).toFixed(1)} years ago`;
}

export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "–";
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

export const STATUS_LABEL: Record<ScrapeStatus | "not_queued_yet", string> = {
  ok: "Scraped",
  no_preview: "No public preview",
  not_channel: "Not a channel",
  not_found: "Not found",
  failed: "Failed",
  pending: "Waiting",
  not_queued_yet: "Not queued yet",
};

export const STATUS_HINT: Record<string, string> = {
  ok: "Channel info and latest posts saved.",
  no_preview: "The channel exists, but its t.me/s/ page is turned off, so only name, description and subscribers are saved.",
  not_channel: "This username is a group, user or bot.",
  not_found: "Telegram says this username doesn't exist. Checked again in 30 days.",
  failed: "The last attempt failed. It's retried automatically.",
  pending: "In the queue, not checked yet.",
};
