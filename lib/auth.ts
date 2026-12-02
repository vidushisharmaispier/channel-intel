import { createHmac, timingSafeEqual } from "node:crypto";

/** Name of the cookie that keeps a browser logged in. */
export const SESSION_COOKIE = "ci_session";
/** How long a login lasts: 30 days. */
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30;

/** The dashboard password from the environment, or null when no login is set up. */
export function dashboardPassword(): string | null {
  const p = process.env.DASHBOARD_PASSWORD;
  return p && p.length > 0 ? p : null;
}

/**
 * The value stored in the cookie. It is derived from the password, so the
 * password itself never sits in the browser, and changing the password
 * logs everyone out.
 */
export function sessionToken(password: string): string {
  return createHmac("sha256", password).update("channel-intel-session-v1").digest("hex");
}

/** Constant-time string comparison, so timing can't reveal how close a guess was. */
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Only allow redirects back into this site after login. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/login")
    ? next
    : "/";
}
