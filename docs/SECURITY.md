# Security configuration
- Security headers: `public/_headers` (HSTS, CSP without inline scripts/styles, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy, COOP). API responses set their own headers in `worker/index.ts`.
- CSP allows only `challenges.cloudflare.com` for Turnstile. No analytics, no third-party fonts, no tracking cookies → no cookie banner needed. If analytics are ever added, update CSP, privacy statement and consent.
- Secrets only via `wrangler secret put`; `.dev.vars` and `.env*` are git-ignored. Never commit keys.
- Input validation server-side; all values HTML-escaped in e-mails; single-line fields reject line breaks.
- No file uploads; no database; no admin interface exposed.
- Dependencies: `npm audit`. Known 2026-12-19: 4 moderate advisories in `css-what` via `svgo` (Astro build-time only, not shipped to visitors). Re-check on each update.
- Privacy statement (`src/pages/privacyverklaring.astro`) describes this exact setup; update it when anything here changes.
