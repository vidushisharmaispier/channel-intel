import { STATUS_HINT, STATUS_LABEL } from "@/lib/format";
import type { Activity } from "@/lib/insights";

const STYLE: Record<string, { dot: string; icon: string }> = {
  ok: { dot: "bg-good", icon: "✓" },
  no_preview: { dot: "bg-warn", icon: "–" },
  failed: { dot: "bg-bad", icon: "!" },
  not_found: { dot: "bg-muted/60", icon: "?" },
  not_channel: { dot: "bg-muted/60", icon: "×" },
  pending: { dot: "bg-line", icon: "…" },
};

/** Status = icon + label (never colour alone). */
export function StatusIcon({ status, size = 16 }: { status: string; size?: number }) {
  const s = STYLE[status] ?? STYLE.pending;
  return (
    <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.62 }} className={`inline-flex flex-none items-center justify-center rounded-full font-semibold text-white ${s.dot} ${status === "no_preview" || status === "pending" ? "text-[#111a2b]" : ""}`}>
      {s.icon}
    </span>
  );
}

export function StatusLabel({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap text-ink" title={STATUS_HINT[status]}>
      <StatusIcon status={status} />
      {STATUS_LABEL[status as keyof typeof STATUS_LABEL] ?? status}
    </span>
  );
}

const ACTIVITY_DOT: Record<Activity["tone"], string> = {
  good: "bg-good",
  warn: "bg-warn",
  idle: "bg-muted/50",
  none: "bg-line",
};

export function ActivityLabel({ activity }: { activity: Activity }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap" title={activity.hint}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${ACTIVITY_DOT[activity.tone]}`} />
      {activity.label}
    </span>
  );
}
