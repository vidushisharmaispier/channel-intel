"use client";

import { useEffect, useState } from "react";

/** Light/dark switch. The choice is saved in this browser. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // storage blocked: the switch still works for this visit
    }
    setDark(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="relative flex flex-none items-center gap-2.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[14px] text-white/80 hover:bg-white/10 hover:text-white"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {dark ? (
          <path d="M10 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM10 1.5v2M10 16.5v2M3.5 3.5l1.4 1.4M15.1 15.1l1.4 1.4M1.5 10h2M16.5 10h2M3.5 16.5l1.4-1.4M15.1 4.9l1.4-1.4" />
        ) : (
          <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7z" />
        )}
      </svg>
      <span className="hidden md:inline">{dark ? "Light mode" : "Dark mode"}</span>
      <span className="sr-only md:hidden">{dark ? "Light mode" : "Dark mode"}</span>
    </button>
  );
}
