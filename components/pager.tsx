import Link from "next/link";
import { fmtInt } from "@/lib/format";

type Params = Record<string, string | string[] | undefined>;

export function pageHref(base: string, params: Params, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    const value = Array.isArray(v) ? v[0] : v;
    if (value && k !== "page") sp.set(k, value);
  }
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `${base}?${qs}` : base;
}

function pageList(page: number, last: number): (number | "gap")[] {
  const pages = new Set([1, last, page - 1, page, page + 1].filter((p) => p >= 1 && p <= last));
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pager({
  base,
  params,
  page,
  pageSize,
  total,
  shown,
  approx,
}: {
  base: string;
  params: Params;
  page: number;
  pageSize: number;
  total: number | null;
  shown: number;
  approx?: boolean;
}) {
  const first = shown ? (page - 1) * pageSize + 1 : 0;
  const lastShown = (page - 1) * pageSize + shown;
  const lastPage = total !== null ? Math.max(1, Math.ceil(total / pageSize)) : shown === pageSize ? page + 1 : page;
  const hasNext = page < lastPage;
  const btn = "flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-[14px]";
  const link = `${btn} border border-line bg-surface hover:border-signal hover:text-signal`;
  const off = `${btn} border border-line text-muted/50`;
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 py-5">
      <p className="num text-[14px] text-muted">
        Showing {shown ? `${fmtInt(first)}–${fmtInt(lastShown)}` : "0"}
        {total !== null ? ` of ${approx ? "about " : ""}${fmtInt(total)}` : ""}
      </p>
      <div className="flex flex-wrap items-center gap-1.5">
        {page > 1 ? <Link className={link} href={pageHref(base, params, page - 1)}>Previous</Link> : <span className={off}>Previous</span>}
        {total !== null && !approx
          ? pageList(page, lastPage).map((p, i) =>
              p === "gap" ? (
                <span key={`g${i}`} className="px-1 text-muted">…</span>
              ) : p === page ? (
                <span key={p} aria-current="page" className={`${btn} num glow-pill font-medium text-white`}>{fmtInt(p)}</span>
              ) : (
                <Link key={p} className={`${link} num`} href={pageHref(base, params, p)}>{fmtInt(p)}</Link>
              ),
            )
          : null}
        {hasNext ? <Link className={link} href={pageHref(base, params, page + 1)}>Next</Link> : <span className={off}>Next</span>}
      </div>
    </nav>
  );
}
