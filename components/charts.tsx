import { fmtInt, fmtShort } from "@/lib/format";

export interface Column {
  key: string;
  label: string; // x-axis label
  value: number;
  tooltip: string; // full sentence shown on hover/focus
  cls?: string; // bar colour class (default: signal blue)
}

function niceMax(max: number): number {
  if (max <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * pow >= max) ?? 10;
  return step * pow;
}

/**
 * Column chart drawn with HTML: thin columns, 4px rounded tops on a shared baseline,
 * recessive gridlines, hover/focus tooltip per column, optional direct value labels
 * and an optional dashed reference line (e.g. the average).
 */
export function ColumnChart({
  data,
  height = 200,
  showValues = false,
  labelEvery = 1,
  reference,
  ariaLabel,
}: {
  data: Column[];
  height?: number;
  showValues?: boolean;
  labelEvery?: number;
  reference?: { value: number; label: string };
  ariaLabel: string;
}) {
  const max = niceMax(Math.max(...data.map((d) => d.value), reference?.value ?? 0));
  const ticks = [max, max / 2, 0];
  return (
    <figure aria-label={ariaLabel} className="m-0">
      <div className="flex gap-3">
        <div className="num flex flex-col justify-between pb-6 text-right text-[11px] text-muted" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 leading-none last:translate-y-0">
              {fmtShort(t)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="relative" style={{ height: height - 24 }}>
            {ticks.map((t, i) => (
              <span key={t} aria-hidden className={`absolute inset-x-0 border-t ${i === 2 ? "border-line" : "border-dashed border-line/70"}`} style={{ top: `${(i / 2) * 100}%` }} />
            ))}
            {reference && reference.value > 0 ? (
              <span aria-hidden className="absolute inset-x-0 z-10 border-t-2 border-dashed border-ink/35" style={{ bottom: `${(reference.value / max) * 100}%` }}>
                <span className="absolute -top-5 right-0 rounded bg-surface px-1 text-[11px] font-medium text-ink/70">{reference.label}</span>
              </span>
            ) : null}
            <div className="absolute inset-0 flex items-end gap-[6px] px-1">
              {data.map((d, i) => {
                const pct = (d.value / max) * 100;
                const side = data.length < 3 ? "tip-c" : i < data.length / 3 ? "tip-l" : i >= (data.length * 2) / 3 ? "tip-r" : "tip-c";
                return (
                  <div key={d.key} tabIndex={0} aria-label={d.tooltip} className="mark relative flex h-full min-w-0 flex-1 items-end justify-center outline-none">
                    {showValues && d.value > 0 ? (
                      <span className="num absolute left-1/2 -translate-x-1/2 text-[12px] font-medium text-ink" style={{ bottom: `calc(${pct}% + 4px)` }}>
                        {fmtShort(d.value)}
                      </span>
                    ) : null}
                    <span
                      className={`bar block w-full max-w-[44px] rounded-t-[4px] ${d.cls ?? "bg-signal"}`}
                      style={{ height: d.value > 0 ? `max(${pct}%, 3px)` : 0 }}
                    />
                    <span
                      role="tooltip"
                      className={`tip ${side} absolute left-1/2 z-20 rounded-lg bg-night px-2.5 py-1.5 text-[12px] whitespace-nowrap text-white shadow-lg dark:border dark:border-white/15 dark:bg-[#26315a]`}
                      style={{ bottom: `calc(${Math.min(pct, 85)}% + ${showValues ? 26 : 8}px)` }}
                    >
                      {d.tooltip}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex h-6 items-end gap-[6px] px-1">
            {data.map((d, i) => (
              <span key={d.key} className="min-w-0 flex-1 overflow-visible text-center text-[11px] whitespace-nowrap text-muted">
                {(data.length - 1 - i) % labelEvery === 0 ? d.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

export interface Segment {
  key: string;
  label: string;
  value: number;
  cls: string;
  icon?: React.ReactNode;
  href?: string;
}

/** Part-to-whole as one bar (2px surface gaps between parts) with a full legend underneath. */
export function SegmentBar({ parts, height = 14, legend = true, columns = 1 }: { parts: Segment[]; height?: number; legend?: boolean; columns?: 1 | 2 }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <div>
      <div className="flex gap-[2px] overflow-hidden rounded-full bg-canvas" style={{ height }}>
        {parts.map((p) =>
          p.value > 0 ? (
            <span key={p.key} className={`mark relative ${p.cls}`} style={{ width: `${(p.value / Math.max(total, 1)) * 100}%`, minWidth: 3 }} title={`${p.label}: ${fmtInt(p.value)}`} />
          ) : null,
        )}
      </div>
      {legend ? (
        <ul className={`mt-4 grid gap-x-8 gap-y-2.5 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
          {parts.map((p) => {
            const share = total ? (p.value / total) * 100 : 0;
            const body = (
              <>
                <span className="flex min-w-0 items-center gap-2">
                  {p.icon ?? <span aria-hidden className={`h-2.5 w-2.5 flex-none rounded-full ${p.cls}`} />}
                  <span className="truncate text-muted">{p.label}</span>
                </span>
                <span className="num flex-none">
                  <span className="font-medium">{fmtInt(p.value)}</span>
                  <span className="ml-1.5 text-[12px] text-muted">{share < 1 && share > 0 ? "<1" : Math.round(share)}%</span>
                </span>
              </>
            );
            return (
              <li key={p.key} className="text-[14px]">
                {p.href ? (
                  <a href={p.href} className="flex items-center justify-between gap-3 rounded hover:underline">
                    {body}
                  </a>
                ) : (
                  <span className="flex items-center justify-between gap-3">{body}</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** Horizontal bars, each directly labelled with its value. */
export function BarList({ rows }: { rows: { key: string; label: string; value: number; cls: string; note?: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.key} className="mark" tabIndex={0} aria-label={`${r.label}: ${fmtInt(r.value)}`}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px]">
            <span className="flex items-center gap-2">
              <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${r.cls}`} />
              {r.label}
            </span>
            <span className="num font-medium">
              {fmtInt(r.value)}
              {r.note ? <span className="ml-1.5 text-[12px] font-normal text-muted">{r.note}</span> : null}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-canvas">
            <span className={`bar block h-full rounded-full ${r.cls}`} style={{ width: `${Math.max((r.value / max) * 100, r.value ? 1 : 0)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
