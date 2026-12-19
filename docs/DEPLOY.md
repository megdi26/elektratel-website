# Deployment

## Preview (no effect on the live site)
1. Elektratel creates a free Cloudflare account (owner: Elektratel; password/2FA stay with the owner).
2. `npx wrangler login` (owner approves in the browser), then `npm run deploy:preview`.
   Wrangler uploads a version and prints a `*.workers.dev` preview URL. The live domain is untouched.
3. Turnstile: Cloudflare dashboard → Turnstile → add widget for the preview hostname (and later elektratel.com).
   Build with `PUBLIC_TURNSTILE_SITE_KEY=<site key>`; `npx wrangler secret put TURNSTILE_SECRET_KEY`.
4. Mail: see `FORMS.md`.

## Go-live (ONLY after explicit written approval)
1. GoDaddy → DNS → export the full zone file. Save it under `13 - Systeem\website\`.
2. Cloudflare → Add site `elektratel.com` (Free plan). Compare the imported records with the export line by line.
   Must exist before switching: `MX 0 elektratel-com.mail.protection.outlook.com`, SPF TXT, `autodiscover` CNAME, any `MS=` / verification TXT, DKIM CNAMEs if created.
   Mail records must be **DNS only (grey cloud)**.
3. GoDaddy → domain → Nameservers → change to the two Cloudflare nameservers. Domain registration stays at GoDaddy.
4. Uncomment `routes` in `wrangler.jsonc` (apex + www as custom domains), set `MAIL_PROVIDER`, `npm run deploy:production`.
5. Verify within the first hour: send and receive mail (both directions), HTTPS on apex + www, both forms (real e-mail arrives), redirects from old URLs, `sitemap.xml`. Submit sitemap in Google Search Console.
6. Keep GoDaddy Website Builder active for 30 days.

## Rollback
- Website only: Cloudflare → Workers → Deployments → roll back to the previous version.
- Full rollback to GoDaddy: switch nameservers back to `ns41.domaincontrol.com` / `ns42.domaincontrol.com` (GoDaddy zone is unchanged), wait for propagation.

## Preview status (2026-12-19)
- Cloudflare Workers Builds is connected to GitHub `main`; every push deploys to https://elektratel-website.bahri-ec3.workers.dev
- Verified: all 16 pages 200, old URLs 301, unknown URL 404, security headers present, mobile menu works.
- The `X-Robots-Tag` host rules in `_headers` were not applied on workers.dev at first check. The preview URL is not linked anywhere; after go-live set `"workers_dev": false` so only elektratel.com serves the site.
- Forms: Microsoft Graph (app `elektratel-website-mail`, Mail.Send) sends from/to the shared mailbox info@elektratel.com. Turnstile widget `elektratel-website` (site key in `src/components/Turnstile.astro`). Secrets set in Cloudflare by the owner. Contact form test e-mail received in info@ on 2026-12-19.
- Open hardening: restrict the Graph app to info@ only (Exchange application access policy / RBAC for Applications). Client secret expires within 24 months — renew before expiry.
