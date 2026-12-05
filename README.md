# Channel Intel dashboard

This Next.js app shows the scraper's data from DigitalOcean Postgres (database `telegram-channel-db`, schema `telegram`). It has four parts:

| Page | What it shows |
|---|---|
| **Overview** | Scraping progress, how fast it's going, where every channel stands, the largest channels, and the ones checked most recently |
| **Channels** | Search by name, username or description; filter by status, subscriber range, or posted in the last N days; sort; export to CSV (up to 10,000 rows) |
| **Channel page** | Description, subscriber and media counts, and the latest posts shown as Telegram-style messages |
| **Posts** | Every saved post; search the text, filter by media type, minimum views, or posts with links; sort by newest or most views |

Database reads only happen on the server (`lib/queries.ts`, plain SQL through `lib/db.ts`). The database settings never reach the browser, because the build fails if `lib/db.ts` is ever imported into browser code.

## Run on your PC
1. Install **Node.js LTS** from https://nodejs.org. Use the default options.
2. In PowerShell:
   ```powershell
   cd $HOME\Downloads\tg-channel-scraper\dashboard-first
   npm install
   npm run dev
   ```
3. Open http://localhost:3001

Put the database connection in `.env.local` (see `.env.example`):
```
DATABASE_URL=postgresql://doadmin:PASSWORD@db-pgsql-blr1-21837-do-user-13768985-0.i.db.ondigitalocean.com:25060/telegram-channel-db?sslmode=require
DB_SCHEMA=telegram
```
Your computer's address must be allowed under the database's **Network Access** in DigitalOcean. If the scraper's `..\.env` has `DATABASE_URL`, `npm run dev` copies it into `.env.local` for you.

## Access
- **Login page:** set `DASHBOARD_PASSWORD` (in Vercel: Settings > Environment Variables, then Redeploy). Visitors then see a login page and type that password. A login lasts 30 days on that browser; **Log out** is at the bottom of the sidebar. Changing the password logs everyone out.
- **No password set:** anyone with the link can open the dashboard.
- Either way, the database settings stay on the server, and search engines are told not to list the site.

## Deploy on Vercel
Vercel's addresses change all the time, so they can't be added to the database's Network Access list. On Vercel the
dashboard therefore sends its queries to the database service on the **telegram-channel-db** droplet (set up with
`setup-droplet.sh` from the bhw-thread project), which runs them **read-only** and answers over HTTPS.

Add these in **Vercel > your project > Settings > Environment Variables** (the values are printed by `setup-droplet.sh`):

| Name | Value |
|---|---|
| `DB_PROXY_URL` | `https://168.144.217.180:8787` |
| `CI_QUERY_KEY` | the Channel Intel key from the droplet |
| `DB_PROXY_CERT` | the droplet certificate (all lines, BEGIN to END) |
| `DB_SCHEMA` | `telegram` (optional) |
| `DASHBOARD_PASSWORD` | the password for the login page (leave out to keep the site open) |

Delete the old `SUPABASE_URL` and `SUPABASE_SECRET_KEY`. Then **Deployments > the latest one > ... > Redeploy**.

## Charts
The overview charts use the `tcd_*` functions in the `telegram` schema. `setup-droplet.sh` copies them there from the
Supabase versions that came over with the data. Until they exist, those charts show a note.

## Project layout
| Path | What it holds |
|---|---|
| `app/` | Pages: `/`, `/channels`, `/channels/[id]`, `/posts`, and `/api/export/channels` (the CSV export) |
| `components/` | Table, post bubble, media-mix bar, filters, pager |
| `lib/queries.ts` | All database queries, in one place for the SaaS work later |
| `lib/db.ts` | Server-only database access: direct (`DATABASE_URL`) or through the droplet (`DB_PROXY_URL`) |
| `middleware.ts`, `app/login/`, `lib/auth.ts` | Login page and the guard that sends visitors to it; user accounts can replace it for the SaaS |
