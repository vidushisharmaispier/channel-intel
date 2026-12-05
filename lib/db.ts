import "server-only";

import fs from "node:fs";
import https from "node:https";
import path from "node:path";
import pg from "pg";

/**
 * Database access for the dashboard (DigitalOcean Postgres, database telegram-channel-db, schema telegram).
 *
 *  • On your computer:  DATABASE_URL=postgresql://doadmin:…@HOST:25060/telegram-channel-db?sslmode=require
 *  • On Vercel:          DB_PROXY_URL / CI_QUERY_KEY / DB_PROXY_CERT — queries go through the database service
 *                        on the droplet (Vercel's addresses can't be added to the database's Network Access list).
 *                        The droplet runs them read-only.
 *  • DB_SCHEMA (optional, default "telegram")
 *
 * "server-only" makes the build fail if this file is ever imported into browser code.
 */

/** Thrown when the database settings aren't configured. */
export class ConfigError extends Error {}

const clean = (v: string | undefined) => String(v ?? "").trim().replace(/^["']|["']$/g, "");

// On your computer, the project's own .env.local / .env must win: Next.js normally lets a variable that is already
// set in Windows (e.g. a DATABASE_URL left from another project) override them. Vercel has no such files.
const DB_KEYS = ["DATABASE_URL", "DB_SCHEMA", "DB_PROXY_URL", "CI_QUERY_KEY", "DB_PROXY_CERT"] as const;
let fileValues: Record<string, string> | null = null;
function fromFiles(): Record<string, string> {
  if (fileValues) return fileValues;
  fileValues = {};
  if (process.env.VERCEL) return fileValues;
  for (const name of [".env", ".env.local"]) {
    let text = "";
    try { text = fs.readFileSync(path.join(process.cwd(), name), "utf8"); } catch { continue; }
    for (const line of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!m || !(DB_KEYS as readonly string[]).includes(m[1])) continue;
      const v = m[2].trim();
      fileValues[m[1]] = /^(["']).*\1$/.test(v) ? v.slice(1, -1) : v.replace(/\s+#.*$/, "");
    }
  }
  return fileValues;
}
function env(key: (typeof DB_KEYS)[number]): string {
  const f = fromFiles();
  return clean(key in f ? f[key] : process.env[key]);
}

export function schema(): string {
  const s = env("DB_SCHEMA") || "telegram";
  if (!/^[a-z_][a-z0-9_]*$/i.test(s)) throw new ConfigError(`DB_SCHEMA "${s}" isn't a valid schema name`);
  return s;
}

/** A table name in the dashboard's schema, e.g. t("telegram_channel_details") -> "telegram"."telegram_channel_details". */
export const t = (table: string) => `"${schema()}"."${table}"`;

// Same answers Supabase gave: numbers as numbers, dates as "2026-12-05", timestamps as ISO text.
const TYPES = {
  getTypeParser(oid: number, format?: "text" | "binary") {
    if (oid === 20 || oid === 1700) return (v: string | null) => (v === null ? null : Number(v));
    if (oid === 1082) return (v: string) => v;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const base = (pg.types.getTypeParser as any)(oid, format);
    if (oid === 1114 || oid === 1184) {
      return (v: string) => {
        const d = base(v);
        return d instanceof Date && !Number.isNaN(d.getTime()) ? d.toISOString() : d;
      };
    }
    return base;
  },
};

// ---------- direct connection (your computer) ----------
declare global {
  // eslint-disable-next-line no-var
  var __ciPool: pg.Pool | undefined;
}

function directPool(url: string): pg.Pool {
  if (globalThis.__ciPool) return globalThis.__ciPool;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new ConfigError(
      "DATABASE_URL isn't a valid address. It must look like postgresql://doadmin:PASSWORD@HOST:25060/telegram-channel-db?sslmode=require (write # as %23 and @ as %40 in the password).",
    );
  }
  const mode = (u.searchParams.get("sslmode") || "require").toLowerCase();
  ["sslmode", "sslrootcert", "sslcert", "sslkey", "uselibpqcompat"].forEach((k) => u.searchParams.delete(k));
  globalThis.__ciPool = new pg.Pool({
    connectionString: u.toString(),
    // DigitalOcean's certificate is signed by its own CA: encrypted, without a CA file
    ssl: mode === "disable" ? false : { rejectUnauthorized: false },
    max: 4,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
  });
  return globalThis.__ciPool;
}

// ---------- through the droplet (Vercel) ----------
function normalizePem(value: string): string {
  const v = clean(value).replace(/\\n/g, "\n");
  const m = v.match(/-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/);
  if (!m) return v;
  const b64 = m[1].replace(/[^A-Za-z0-9+/=]/g, "");
  return `-----BEGIN CERTIFICATE-----\n${(b64.match(/.{1,64}/g) ?? []).join("\n")}\n-----END CERTIFICATE-----\n`;
}

function viaDroplet<T>(sql: string, params: unknown[]): Promise<T[]> {
  const url = new URL(env("DB_PROXY_URL").replace(/\/+$/, "") + "/ci/query");
  const key = env("CI_QUERY_KEY");
  const ca = normalizePem(env("DB_PROXY_CERT"));
  if (!key || !ca) {
    return Promise.reject(new ConfigError("CI_QUERY_KEY and DB_PROXY_CERT must be set together with DB_PROXY_URL (Vercel > Project Settings > Environment Variables), then redeploy."));
  }
  const payload = JSON.stringify({ sql, params });
  return new Promise((resolve, reject) => {
    const req = https.request(
      url,
      {
        method: "POST",
        ca,
        rejectUnauthorized: true,
        timeout: 25_000,
        headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload), "X-CI-Key": key },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          let out: { rows?: T[]; error?: string; code?: string } = {};
          try { out = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"); } catch { /* handled below */ }
          if (res.statusCode === 200 && Array.isArray(out.rows)) return resolve(out.rows);
          if (res.statusCode === 401) return reject(new ConfigError("The droplet rejected CI_QUERY_KEY. Copy it again from the droplet setup output."));
          reject(Object.assign(new Error(out.error || `Database service error (${res.statusCode})`), { code: out.code }));
        });
      },
    );
    req.on("timeout", () => req.destroy(Object.assign(new Error("timeout"), { code: "ETIMEDOUT" })));
    req.on("error", (e: NodeJS.ErrnoException) => {
      if (/certificate|self.signed|altname|CERT_/i.test(`${e.code} ${e.message}`)) {
        return reject(new ConfigError(`The droplet's certificate doesn't match DB_PROXY_CERT (${e.code || e.message}). Copy it again from the droplet.`));
      }
      reject(Object.assign(new Error(`Can't reach the database service at ${url.host} (${e.code || e.message})`), { code: e.code }));
    });
    req.end(payload);
  });
}

/** Run one SELECT and return its rows. */
export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const direct = env("DATABASE_URL");
  if (env("DB_PROXY_URL")) return viaDroplet<T>(text, params);
  if (!direct) {
    throw new ConfigError(
      "The database isn't configured. On your computer: put DATABASE_URL in .env.local and restart. On Vercel: add DB_PROXY_URL, CI_QUERY_KEY and DB_PROXY_CERT in Project Settings > Environment Variables, then redeploy.",
    );
  }
  const res = await directPool(direct).query({ text, values: params, types: TYPES });
  return res.rows as T[];
}
