import { fmtCount } from "@/lib/format";

export const MEDIA = [
  { key: "photo", label: "Photos", cls: "bg-m-photo" },
  { key: "video", label: "Videos", cls: "bg-m-video" },
  { key: "file", label: "Files", cls: "bg-m-file" },
  { key: "link", label: "Links", cls: "bg-m-link" },
] as const;

type Counts = { photo: number | null; video: number | null; file: number | null; link: number | null };

/** What a channel posts, as one bar: photos / videos / files / links (2px gaps between parts). */
export function MediaMix({ counts, rounded, width = 120, height = 8 }: { counts: Counts; rounded?: boolean | null; width?: number | string; height?: number }) {
  const total = MEDIA.reduce((sum, p) => sum + (counts[p.key] ?? 0), 0);
  if (!total) return <span className="text-[13px] text-muted">–</span>;
  const title = MEDIA.map((p) => `${fmtCount(counts[p.key], rounded)} ${p.label.toLowerCase()}`).join(", ");
  return (
    <span className="inline-flex gap-[2px] overflow-hidden rounded-full bg-canvas" style={{ width, height }} title={title} role="img" aria-label={title}>
      {MEDIA.map((p) => {
        const value = counts[p.key] ?? 0;
        return value ? <span key={p.key} className={p.cls} style={{ width: `${(value / total) * 100}%`, minWidth: 2 }} /> : null;
      })}
    </span>
  );
}

export function MediaLegend() {
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
      {MEDIA.map((p) => (
        <span key={p.key} className="inline-flex items-center gap-1.5">
          <span aria-hidden className={`h-2 w-2 rounded-full ${p.cls}`} />
          {p.label}
        </span>
      ))}
    </span>
  );
}
