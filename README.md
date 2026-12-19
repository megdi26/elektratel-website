# elektratel.com — website source

Static Astro site + one small Cloudflare Worker for the forms. Dutch content, English documentation.

## Quick start
```bash
npm ci
npm run build          # builds dist/
npm test               # form endpoint tests (mocked Turnstile + mail)
npm run check:links    # internal link check on dist/
npx wrangler dev       # local site + forms on http://127.0.0.1:8787 (copy .dev.vars.example to .dev.vars)
```

## Structure
| Path | What it is |
| --- | --- |
| `src/config/site.ts` | **All company data** (name, KvK, btw, address, phone, e-mail) and the menus. Change contact details here only. |
| `src/data/services.ts` | List of services (menu, cards, footer). |
| `src/data/projects.ts` | Project portfolio structure — empty until verified projects are added. |
| `src/data/qualifications.ts` | Personal/company qualifications — empty until verified. |
| `src/data/process.ts` | The six "Onze werkwijze" steps. |
| `src/pages/` | One file per page; URL = file path (`diensten/patchkasten.astro` → `/diensten/patchkasten`). |
| `src/layouts/` | `BaseLayout` (SEO head, JSON-LD, header/footer), `ServiceLayout` (all service pages). |
| `src/components/` | Header, Footer, PageHero, ServiceCard, CtaBand, Timeline, forms, Icon (own SVG icons). |
| `src/styles/` | Design tokens and layout CSS. |
| `public/` | Images, favicons, `robots.txt`, `_redirects` (old GoDaddy URLs), `_headers` (security headers). |
| `worker/` | Form endpoint: validation, Turnstile, rate limit, mail delivery. |
| `docs/` | Deployment, forms, security, SEO, images, integration. |

## Common changes
- **Edit page text:** open the page in `src/pages/`, change the Dutch text between the tags, build, check.
- **Add a service:** add an entry to `src/data/services.ts` (slug, title, summary, icon) and copy an existing file in `src/pages/diensten/` to `<slug>.astro`. Menu, footer, cards and sitemap update automatically.
- **Add a verified project:** add an object to `projects` in `src/data/projects.ts`. It only shows when `publish: true` **and** `referencePermission: true`. Set `performedBy: 'oprichters-als-zzp'` for earlier freelance work — the card then shows the required disclaimer. Never mark `status: 'afgerond'` without confirmation.
- **Add photos:** put an optimised `.webp` in `public/img/`, register it in `docs/IMAGE-REGISTER.md` (source, licence, page). Stock or AI images must not look like Elektratel projects; if they could, the caption must read "Illustratieve afbeelding".
- **Add a certificate:** add it to `src/data/qualifications.ts` with the correct `kind`. Personal certificates never imply a company certification. No logos without authorisation.
- **Contact details:** `src/config/site.ts` only.

## Restore a previous version
Every change is a git commit. `git log` → `git revert <commit>` (or redeploy an earlier version in Cloudflare: Workers → elektratel-website → Deployments → Rollback).

## Status (2026-12-19)
Built and tested locally. Not deployed. GoDaddy site remains live. See `docs/DEPLOY.md`.
