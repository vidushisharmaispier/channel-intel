// Copies the Supabase settings from the scraper's ../.env into .env.local,
// so the dashboard uses the same key without you pasting it again.
// Only the two Supabase lines are replaced; every other line in .env.local
// (e.g. DASHBOARD_PASSWORD) is kept exactly as you wrote it, quotes included.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const scraperEnv = join(root, "..", ".env");
const localEnv = join(root, ".env.local");

function parse(text) {
  const out = {};
  for (const raw of text.replace(/^﻿/, "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    let value = line.slice(i + 1).trim();
    if (value.startsWith("#")) value = "";
    value = value.replace(/\s+#.*$/, "").replace(/^["']|["']$/g, "");
    out[line.slice(0, i).trim()] = value;
  }
  return out;
}

if (!existsSync(scraperEnv)) {
  console.log("[env] ../.env not found - using .env.local / environment variables as they are.");
  process.exit(0);
}

const source = parse(readFileSync(scraperEnv, "utf8"));
const wanted = {
  SUPABASE_URL: source.SUPABASE_URL,
  SUPABASE_SECRET_KEY: source.SUPABASE_SECRET_KEY || source.SUPABASE_SERVICE_ROLE_KEY,
};
if (!wanted.SUPABASE_URL || !wanted.SUPABASE_SECRET_KEY) {
  console.log("[env] ../.env has no Supabase URL/key yet - run the scraper's setup first.");
  process.exit(0);
}

const lines = existsSync(localEnv) ? readFileSync(localEnv, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/) : [];
const done = new Set();
const out = lines.map((line) => {
  const key = line.trim().split("=")[0].trim();
  if (key in wanted && line.includes("=") && !line.trim().startsWith("#")) {
    done.add(key);
    return `${key}=${wanted[key]}`;
  }
  return line;
});
while (out.length && out[out.length - 1].trim() === "") out.pop();
for (const [k, v] of Object.entries(wanted)) if (!done.has(k)) out.push(`${k}=${v}`);
writeFileSync(localEnv, out.join("\n") + "\n", "utf8");
console.log(`[env] Supabase settings copied from ../.env (key starts with ${wanted.SUPABASE_SECRET_KEY.slice(0, 10)})`);
