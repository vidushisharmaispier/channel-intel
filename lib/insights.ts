import type { Post } from "./types";

export const TIERS = [
  { key: "t1", label: "Under 1K", min: 0, max: 999, cls: "bg-t1" },
  { key: "t2", label: "1K–10K", min: 1_000, max: 9_999, cls: "bg-t2" },
  { key: "t3", label: "10K–100K", min: 10_000, max: 99_999, cls: "bg-t3" },
  { key: "t4", label: "100K–1M", min: 100_000, max: 999_999, cls: "bg-t4" },
  { key: "t5", label: "1M+", min: 1_000_000, max: 0, cls: "bg-t5" },
] as const;

export function tierOf(subscribers: number | null | undefined) {
  if (subscribers === null || subscribers === undefined) return null;
  return [...TIERS].reverse().find((t) => subscribers >= t.min) ?? TIERS[0];
}

export type Activity = { label: string; tone: "good" | "warn" | "idle" | "none"; hint: string };

/** How recently the channel posted (from its newest saved post). */
export function activityOf(latestPostAt: string | null | undefined): Activity {
  if (!latestPostAt) return { label: "No posts seen", tone: "none", hint: "No public posts were saved." };
  const days = (Date.now() - new Date(latestPostAt).getTime()) / 86_400_000;
  if (days <= 2) return { label: "Active", tone: "good", hint: "Posted in the last 2 days." };
  if (days <= 14) return { label: "This fortnight", tone: "good", hint: "Posted in the last 14 days." };
  if (days <= 60) return { label: "Slowing", tone: "warn", hint: "Last post 2 weeks to 2 months ago." };
  return { label: "Dormant", tone: "idle", hint: "No post for over 2 months." };
}

const GRADIENTS = [
  ["#1f6fd6", "#3b2fb0"], // blue -> indigo
  ["#4b3bd4", "#8a3fc2"], // indigo -> violet
  ["#0f8f8a", "#1f5fc4"], // teal -> blue
  ["#7b3fd0", "#c2357f"], // violet -> magenta
  ["#1d8fd8", "#1b4fae"], // sky -> deep blue
  ["#0c8f6a", "#0f6c8f"], // emerald -> teal
  ["#c23a5f", "#5b3bc4"], // rose -> violet
  ["#33508f", "#1a2a55"], // slate blue -> navy
];

/** A stable header gradient per channel, picked from a curated set. */
const DARK_GRADIENTS = [
  ["#16244f", "#231a52"],
  ["#231a52", "#3a1a55"],
  ["#0f3340", "#142a55"],
  ["#2e1a55", "#4a1a42"],
  ["#122b52", "#1a2160"],
  ["#0f3a33", "#0f2f45"],
  ["#45182e", "#2a1a55"],
  ["#3f2418", "#451a2e"],
];

/** Same pick as channelGradient, toned down for dark mode. */
export function channelGradientDark(username: string): string {
  let h = 0;
  for (const ch of username.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = DARK_GRADIENTS[h % DARK_GRADIENTS.length];
  return `linear-gradient(125deg, ${a}, ${b})`;
}

export function channelGradient(username: string): string {
  let h = 0;
  for (const ch of username.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [a, b] = GRADIENTS[h % GRADIENTS.length];
  return `linear-gradient(125deg, ${a}, ${b})`;
}

export interface PostStats {
  sample: number;
  avgViews: number | null;
  viewRate: number | null; // avg views / subscribers
  perWeek: number | null;
}

/** Engagement figures computed from the saved posts (the latest 10). */
export function postStats(posts: Post[], subscribers: number | null): PostStats {
  const withViews = posts.filter((p) => p.views !== null);
  const avgViews = withViews.length ? withViews.reduce((s, p) => s + (p.views ?? 0), 0) / withViews.length : null;
  const dated = posts.map((p) => (p.published_at ? new Date(p.published_at).getTime() : NaN)).filter(Number.isFinite).sort((a, b) => a - b);
  let perWeek: number | null = null;
  if (dated.length >= 2) {
    const spanDays = (dated[dated.length - 1] - dated[0]) / 86_400_000;
    perWeek = spanDays > 0 ? ((dated.length - 1) / spanDays) * 7 : null;
  }
  return {
    sample: posts.length,
    avgViews,
    viewRate: avgViews !== null && subscribers ? avgViews / subscribers : null,
    perWeek,
  };
}
