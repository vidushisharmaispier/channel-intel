import Link from "next/link";

const input =
  "h-10 rounded-lg border border-line bg-surface px-3 dark:bg-[#0e1528] text-[14px] text-ink placeholder:text-muted/70 focus:border-signal focus:ring-2 focus:ring-signal/15 focus:outline-none";

export function Field({ label, children, grow }: { label: string; children: React.ReactNode; grow?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 ${grow ? "min-w-[220px] flex-1" : ""}`}>
      <span className="text-[13px] text-muted">{label}</span>
      {children}
    </label>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${input} ${props.className ?? ""}`} />;
}

export function Select({ options, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { options: Record<string, string> }) {
  return (
    <select {...props} className={`${input} pr-8`}>
      {Object.entries(options).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}

export function FilterActions({ resetHref, extra }: { resetHref: string; extra?: React.ReactNode }) {
  return (
    <div className="flex items-end gap-2">
      <button type="submit" className="btn-grad h-10 rounded-lg px-5 text-[14px] font-medium text-white">
        Apply filters
      </button>
      <Link href={resetHref} className="flex h-10 items-center rounded-lg px-3 text-[14px] text-muted hover:text-ink">
        Reset
      </Link>
      {extra}
    </div>
  );
}
