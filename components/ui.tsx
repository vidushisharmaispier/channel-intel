export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-1 text-[14px] text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function Card({
  title,
  subtitle,
  action,
  icon,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`card min-w-0 p-5 md:p-6 ${className}`}>
      {title ? (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            {icon}
            <div>
            <h2 className="text-[16px] font-semibold">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-[13px] text-muted">{subtitle}</p> : null}
            </div>
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const FILLS = {
  blue: {
    bg: "from-[#2563eb] to-[#4f46e5] dark:from-[#16244f] dark:to-[#141d42] dark:border-[#26356a]",
    value: "dark:text-[#8ab4ff]",
    ring: "dark:bg-[#3b82f6]/20",
  },
  violet: {
    bg: "from-[#7c3aed] to-[#c026d3] dark:from-[#241a4f] dark:to-[#2a1845] dark:border-[#3a2a6e]",
    value: "dark:text-[#c4a6ff]",
    ring: "dark:bg-[#a855f7]/20",
  },
  aqua: {
    bg: "from-[#0d9488] to-[#0284c7] dark:from-[#0f2f3a] dark:to-[#11263f] dark:border-[#1d4652]",
    value: "dark:text-[#5eead4]",
    ring: "dark:bg-[#14b8a6]/20",
  },
  orange: {
    bg: "from-[#f97316] to-[#e11d48] dark:from-[#3a1f1a] dark:to-[#3a1a2a] dark:border-[#56302a]",
    value: "dark:text-[#fdba74]",
    ring: "dark:bg-[#f97316]/20",
  },
} as const;

export type Accent = keyof typeof FILLS;

export function StatTile({
  label,
  value,
  note,
  accent = "blue",
  children,
}: {
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  accent?: Accent;
  children?: React.ReactNode;
}) {
  const f = FILLS[accent];
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-transparent bg-gradient-to-br p-5 text-white shadow-[0_10px_24px_-14px_rgba(30,27,75,0.7)] dark:shadow-none ${f.bg}`}>
      <span aria-hidden className={`absolute -top-10 -right-8 h-28 w-28 rounded-full bg-white/12 ${f.ring}`} />
      <span aria-hidden className={`absolute -right-2 -bottom-12 h-24 w-24 rounded-full bg-white/8 ${f.ring}`} />
      <p className="relative text-[13px] text-white/85 dark:text-ink/75">{label}</p>
      <p className={`num relative mt-1.5 text-[30px] leading-none font-semibold tracking-tight ${f.value}`}>{value}</p>
      {note ? <p className="relative mt-2 text-[13px] text-white/80 dark:text-ink/65">{note}</p> : null}
      {children ? <div className="relative">{children}</div> : null}
    </div>
  );
}

const CHIPS = {
  blue: "from-[#3b82f6] to-[#2563eb]",
  violet: "from-[#8b5cf6] to-[#7c3aed]",
  aqua: "from-[#14b8a6] to-[#0891b2]",
  orange: "from-[#fb923c] to-[#f43f5e]",
  green: "from-[#22c55e] to-[#0d9488]",
} as const;

export function CardIcon({ tone, d }: { tone: keyof typeof CHIPS; d: string }) {
  return (
    <span aria-hidden className={`flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-gradient-to-br text-white ${CHIPS[tone]}`}>
      <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
      </svg>
    </span>
  );
}

export const ICON = {
  bars: "M3 16h14M5 13V9M9 13V5M13 13V8M17 13V3",
  pie: "M10 3a7 7 0 1 0 7 7h-7z M12 2.5V8h5.5A5.5 5.5 0 0 0 12 2.5z",
  people: "M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 17a5 5 0 0 1 10 0M14 9a2.5 2.5 0 1 0 0-5M15 12.5a4.5 4.5 0 0 1 3 4.5",
  media: "M3 4h14v12H3zM3 13l4-4 3 3 2-2 5 5",
  trophy: "M6 3h8v4a4 4 0 0 1-8 0zM6 5H3v1a3 3 0 0 0 3 3M14 5h3v1a3 3 0 0 1-3 3M10 11v3M7 17h6",
  clock: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 6v4l3 2",
  text: "M4 5h12M4 9h12M4 13h8",
  info: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM10 9v5M10 6.5v.5",
  chat: "M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z",
  eye: "M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10zM10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
} as const;

export function SetupNote({ file }: { file: string }) {
  return (
    <p className="rounded-lg border border-dashed border-line bg-canvas/60 px-4 py-6 text-center text-[13px] text-muted">
      Run <span className="font-medium text-ink">{file}</span> in the Supabase SQL Editor to see this chart.
    </p>
  );
}
