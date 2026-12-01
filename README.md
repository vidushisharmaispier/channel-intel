# Channel Intel dashboard

This Next.js app shows the data the scraper saves to Supabase. It has four parts:

| Page | What it shows |
|---|---|
| **Overview** | Scraping progress, how fast it's going, where every channel stands, the largest channels, and the ones checked most recently |
| **Channels** | Search by name, username or description; filter by status, subscriber range, or posted in the last N days; sort; export to CSV (up to 10,000 rows) |
| **Channel page** | Description, subscriber and media counts, and the latest posts shown as Telegram-style messages |
| **Posts** | Every saved post; search the text, filter by media type, minimum views, or posts with links; sort by newest or most views |

Database reads only happen on the server (`lib/queries.ts`). The secret key never reaches the browser, because the build fails if it's ever imported into browser code.

## Run on your PC
1. Install **Node.js LTS** from https://nodejs.org. Use the default options.
2. In PowerShell:
   ```powershell
   cd $HOME\Downloads\tg-channel-scraper\dashboard-first
   npm install
   npm run dev
   ```
3. Open http://localhost:3001

`npm run dev` copies the Supabase URL and key from the scraper's `..\.env` into `.env.local`, so you don't have to enter them again.

## Password
- **On your PC with `npm run dev`:** no password is needed.
- **Anywhere else:** add `DASHBOARD_PASSWORD=your-password` to `dashboard/.env.local`. The browser then asks for it, and any username works. In production (`npm run build`, then `npm start`) the dashboard refuses to open without a password.

## Charts (one time)
Run `../sql/003_dashboard_charts.sql` in the Supabase SQL Editor. It adds 3 read-only functions that feed the overview charts:
- channels checked per day
- channel sizes
- what channels post

Until you run it, those charts show a note telling you to run it.

## Faster sorting (optional)
For faster sorting on large tables, run `../sql/002_dashboard_indexes.sql` in the Supabase SQL Editor. It only adds indexes to the scraper's own tables.

## Project layout
| Path | What it holds |
|---|---|
| `app/` | Pages: `/`, `/channels`, `/channels/[id]`, `/posts`, and `/api/export/channels` (the CSV export) |
| `components/` | Table, post bubble, media-mix bar, filters, pager |
| `lib/queries.ts` | All database queries, in one place for the SaaS work later |
| `lib/supabase.ts` | Server-only Supabase client |
| `middleware.ts` | Password gate; Supabase login will replace it for the SaaS |
