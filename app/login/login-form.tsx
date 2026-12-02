"use client";

import { useActionState, useState } from "react";
import { login, type LoginState } from "./actions";

const initial: LoginState = { error: null };

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, initial);
  const [show, setShow] = useState(false);
  // Each failed try returns a new state object; typing hides that try's error.
  const [dismissed, setDismissed] = useState<LoginState | null>(null);
  const error = dismissed === state ? null : state.error;

  return (
    <form action={action} className="mt-7 space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-ink">
          Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={show ? "text" : "password"}
            // Ask browsers and password managers not to fill this in, so
            // logging out really locks the dashboard on a shared computer.
            autoComplete="off"
            data-1p-ignore
            data-lpignore="true"
            data-bwignore
            autoFocus
            required
            onChange={() => setDismissed(state)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "login-error" : undefined}
            className={`w-full rounded-xl border bg-surface px-3.5 py-2.5 pr-16 text-[15px] text-ink outline-none transition-colors placeholder:text-muted focus:border-signal focus:ring-4 focus:ring-signal/15 ${
              error ? "border-bad" : "border-line"
            }`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-pressed={show}
            className="absolute inset-y-1.5 right-1.5 rounded-lg px-2.5 text-[13px] font-medium text-muted hover:bg-signal-soft hover:text-signal"
          >
            {show ? "Hide" : "Show"}
          </button>
        </div>
        {error && (
          <p id="login-error" role="alert" className="mt-2 flex items-start gap-1.5 text-[13px] text-bad">
            <svg aria-hidden viewBox="0 0 20 20" className="mt-[2px] h-4 w-4 flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <circle cx="10" cy="10" r="7.5" />
              <path d="M10 6v4.5M10 13.5v.01" />
            </svg>
            {error}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="btn-grad flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[15px] font-medium text-white disabled:opacity-70"
      >
        {pending && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
        {pending ? "Checking…" : "Log in"}
      </button>
    </form>
  );
}
