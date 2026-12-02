import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dashboardPassword, safeNext } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  // No password set up: nothing to log in to.
  if (!dashboardPassword()) redirect(next);

  return (
    // Covers the whole window, sidebar included.
    <div className="login-screen fixed inset-0 z-50 flex items-center justify-center overflow-y-auto px-5 py-10">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#22d3ee] via-[#3b82f6] to-[#8b5cf6] text-[14px] font-semibold text-white shadow-[0_4px_14px_-4px_rgba(99,102,241,0.8)]">
            CI
          </span>
          <span className="text-[18px] font-semibold tracking-tight text-white">Channel Intel</span>
        </div>

        <div className="card px-7 py-8 shadow-[0_30px_60px_-20px_rgba(8,10,40,0.6)]">
          <h1 className="text-[22px] font-semibold tracking-tight text-ink">Log in to the dashboard</h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted">
            Enter the team password to see your Telegram channel data.
          </p>
          <LoginForm next={next} />
        </div>

        <p className="mt-5 text-center text-[12.5px] text-white/50">
          You stay logged in on this browser for 30 days.
        </p>
      </div>
    </div>
  );
}
