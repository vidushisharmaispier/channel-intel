import { ConfigError } from "@/lib/db";

/** Turns database errors into a message that says what to do. */
export function explainError(error: unknown): { title: string; detail: string } {
  if (error instanceof ConfigError) return { title: "The database isn't connected", detail: error.message };
  const e = error as { message?: string; code?: string; hint?: string };
  const message = e?.message ?? String(error);
  if (e?.code === "42501" || /permission denied/i.test(message)) {
    return { title: "The database user can't read these tables", detail: `${message}. Check the user in DATABASE_URL (doadmin can read everything).` };
  }
  if (e?.code === "42883" || e?.code === "42P01" || /does not exist/i.test(message)) {
    return {
      title: "Scraper tables or functions are missing",
      detail: `${message}. The dashboard reads the "telegram" schema of telegram-channel-db; run setup-droplet.sh on the droplet again to install the functions.`,
    };
  }
  if (e?.code === "28P01" || /password authentication failed/i.test(message)) {
    return { title: "The database rejected the password", detail: `${message}. Check DATABASE_URL.` };
  }
  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|EHOSTUNREACH|timeout|Can't reach/i.test(message)) {
    return {
      title: "Can't reach the database",
      detail: `${message}. On your computer: check DATABASE_URL and that your address is allowed under Network Access in DigitalOcean. On Vercel: check DB_PROXY_URL and that the droplet service is running.`,
    };
  }
  return { title: "Couldn't load data", detail: message };
}

export function ErrorPanel({ error }: { error: unknown }) {
  const { title, detail } = explainError(error);
  return (
    <div role="alert" className="max-w-2xl rounded-lg border border-bad/30 bg-surface px-5 py-4">
      <p className="font-semibold text-bad">{title}</p>
      <p className="mt-1 text-[14px] break-words text-muted">{detail}</p>
    </div>
  );
}
