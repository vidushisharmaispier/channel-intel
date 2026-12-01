import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Thrown when the Supabase URL or secret key isn't configured. */
export class ConfigError extends Error {}

let client: SupabaseClient | null = null;

/**
 * Server-only Supabase client using the secret key.
 * "server-only" makes the build fail if this is ever imported into browser code,
 * so the key can't leak to visitors.
 */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new ConfigError(
      "SUPABASE_URL and SUPABASE_SECRET_KEY are not set. On Vercel: add them in Project Settings > Environment Variables, then redeploy. On your own computer: put them in .env.local (or run the scraper's setup) and restart.",
    );
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return client;
}
