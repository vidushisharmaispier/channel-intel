import { ConfigError } from "@/lib/supabase";

/** Turns database errors into a message that says what to do. */
export function explainError(error: unknown): { title: string; detail: string } {
  if (error instanceof ConfigError) return { title: "Supabase isn't connected", detail: error.message };
  const e = error as { message?: string; code?: string; hint?: string };
  const message = e?.message ?? String(error);
  if (e?.code === "42501" || /permission denied/i.test(message)) {
    return {
      title: "The secret key can't read these tables",
      detail: `${message}. Run sql/001_telegram_channel_details.sql again in the Supabase SQL Editor; it grants the needed read access.`,
    };
  }
  if (e?.code === "PGRST202" || e?.code === "42P01" || /does not exist|could not find/i.test(message)) {
    return {
      title: "Scraper tables or functions are missing",
      detail: `${message}. Run sql/001_telegram_channel_details.sql in the Supabase SQL Editor.`,
    };
  }
  if (/invalid api key|jwt|unauthorized/i.test(message)) {
    return { title: "Supabase rejected the key", detail: `${message}. Check SUPABASE_SECRET_KEY (run the scraper's setup again).` };
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|timeout/i.test(message)) {
    return { title: "Can't reach Supabase", detail: `${message}. Check the internet connection and SUPABASE_URL.` };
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
