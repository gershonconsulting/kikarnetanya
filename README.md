# Kikar Netanya website

Live address (planned): https://kikarnetanya.com

Same model as pelicanbaysintmaarten.com: static pages plus Cloudflare Pages Functions and a D1 database.

- `public/`: the site (home page, `/friends` booking calendar, `/friends/admin`)
- `functions/`: inquiry form, accounts, booking requests, calendar availability
- `schema.sql`: database tables, apply once to the D1 database bound as `DB`

Deploy: Cloudflare Pages project `kikarnetanya`, output folder `public`, no build command. Settings are in `wrangler.toml`.

Variables: `ADMIN_EMAIL` (receives requests), `INQUIRY_TO` (optional), `RESEND_API_KEY`, `EMAIL_FROM`, `SITE_URL`,
`AIRBNB_ICS_URL` (secret, Airbnb's calendar export), `CALENDAR_ICS_URL` or the Google OAuth set used by the Pelican Bay site. The public ones are in `wrangler.toml`; keep keys and calendar addresses in Cloudflare, never in this folder.
Admin access: register on `/friends`, then set `status = 'approved', is_admin = 1` on that row of `users` in D1.

Calendar feed for Airbnb: `/calendar/<key>.ics`, address shown on `/friends/admin`. It lists approved friend stays and tagged calendar events, dates only.

Never add a `_worker.js` (it caused the Pelican Bay outage).
