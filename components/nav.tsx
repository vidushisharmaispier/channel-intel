"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";
import { logout } from "@/app/login/actions";

const VIEWS = [
  { label: "All channels", query: "" },
  { label: "Largest, 100K+", query: "min=100000" },
  { label: "Active this week", query: "active=7" },
  { label: "No public preview", query: "status=no_preview" },
  { label: "Failed checks", query: "status=failed" },
];

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  overview: "M3 11h4v6H3zM8 6h4v11H8zM13 3h4v14h-4z",
  channels: "M3 5h14M3 10h14M3 15h9",
  posts: "M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z",
};

export function Nav({ canLogOut = false }: { canLogOut?: boolean }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = new URLSearchParams(params.toString());
  current.delete("page");
  const currentQuery = current.toString();

  // The login page has its own full-screen layout.
  if (pathname === "/login") return null;

  const item = (href: string, label: string, icon: keyof typeof ICONS, active: boolean) => (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] whitespace-nowrap ${
        active ? "glow-pill font-medium text-white" : "text-white/70 hover:bg-white/8 hover:text-white"
      }`}
    >
      <Icon d={ICONS[icon]} />
      {label}
    </Link>
  );

  return (
    <nav className="sidebar flex items-center gap-1 overflow-x-auto px-4 py-3 md:sticky md:top-0 md:h-screen md:w-64 md:flex-none md:flex-col md:items-stretch md:gap-1 md:overflow-visible md:px-4 md:py-6">
      <Link href="/" className="mr-3 flex items-center gap-2.5 md:mr-0 md:mb-8 md:px-2">
        <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#22d3ee] via-[#3b82f6] to-[#8b5cf6] shadow-[0_4px_14px_-4px_rgba(99,102,241,0.8)] text-[13px] font-semibold text-white">
          CI
        </span>
        <span className="text-[16px] font-semibold tracking-tight whitespace-nowrap text-white">Channel Intel</span>
      </Link>

      {item("/", "Overview", "overview", pathname === "/")}
      {item("/channels", "Channels", "channels", pathname.startsWith("/channels"))}

      <div className="hidden md:mt-1 md:mb-2 md:ml-[22px] md:flex md:flex-col md:border-l md:border-white/10 md:pl-3">
        {VIEWS.map((v) => {
          const active = pathname === "/channels" && currentQuery === v.query;
          return (
            <Link
              key={v.label}
              href={v.query ? `/channels?${v.query}` : "/channels"}
              aria-current={active ? "page" : undefined}
              className={`rounded-md px-2.5 py-1.5 text-[13px] ${active ? "bg-white/12 font-medium text-white" : "text-white/55 hover:text-white"}`}
            >
              {v.label}
            </Link>
          );
        })}
      </div>

      {item("/posts", "Posts", "posts", pathname.startsWith("/posts"))}

      <div className="ml-auto flex gap-1 md:mt-auto md:ml-0 md:flex-col md:gap-2">
        <ThemeToggle />
        {canLogOut && (
          <form action={logout}>
            <button
              type="submit"
              title="Log out"
              className="relative flex w-full flex-none items-center gap-2.5 rounded-lg px-3 py-2 text-[14px] text-white/70 hover:bg-white/8 hover:text-white"
            >
              <svg aria-hidden viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3.5H5a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 5 16.5h3M12.5 13.5 16 10l-3.5-3.5M16 10H8" />
              </svg>
              <span className="hidden md:inline">Log out</span>
              <span className="sr-only md:hidden">Log out</span>
            </button>
          </form>
        )}
        <p className="hidden px-2 pt-2 text-[12px] leading-relaxed text-white/40 md:block">
          Public data from t.me pages, collected by your scraper.
        </p>
      </div>
    </nav>
  );
}
