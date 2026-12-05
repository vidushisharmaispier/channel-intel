// Copies the database settings (DATABASE_URL, DB_SCHEMA) from the scraper's ../.env into .env.local,
// so the dashboard uses the same database without you pasting it again — once the scraper's .env has them.
// Only those lines are replaced; every other line in .env.local (e.g. DASHBOARD_PASSWORD) is kept as you wrote it.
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
const wanted = {};
if (source.DATABASE_URL) wanted.DATABASE_URL = source.DATABASE_URL;
if (source.DB_SCHEMA) wanted.DB_SCHEMA = source.DB_SCHEMA;
if (!wanted.DATABASE_URL) {
  console.log("[env] ../.env has no DATABASE_URL - using .env.local as it is.");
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
console.log("[env] Database settings copied from ../.env");
