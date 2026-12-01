import { explainError } from "@/components/error-panel";
import { exportChannels, parseChannelFilters } from "@/lib/queries";

export const dynamic = "force-dynamic";

const COLUMNS = [
  "username",
  "channel_name",
  "telegram_url",
  "subscribers",
  "subscribers_rounded",
  "photo_count",
  "video_count",
  "file_count",
  "link_count",
  "latest_post_at",
  "channel_kind",
  "has_preview",
  "is_verified",
  "scrape_status",
  "fetched_at",
  "description",
];

function cell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  // Stop spreadsheet apps from running text that starts like a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const rows = await exportChannels(parseChannelFilters(params));
    const csv = [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n");
    const stamp = new Date().toISOString().slice(0, 10);
    return new Response("﻿" + csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": `attachment; filename="telegram-channels-${stamp}.csv"`,
      },
    });
  } catch (error) {
    const { title, detail } = explainError(error);
    return new Response(`${title}: ${detail}`, { status: 500, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}
