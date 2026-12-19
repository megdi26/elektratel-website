# Forms

Endpoints: `POST /api/offerte`, `POST /api/contact` (`worker/index.ts`). Nothing is stored; each submission becomes one e-mail to `MAIL_TO`.

Checks in order: origin, body size (64 KB), content type, rate limit (5 per 10 min per IP; Cloudflare Rate Limiting binding if configured), file uploads refused, honeypot, Turnstile, field validation (`worker/validation.ts`). Success (`200 {ok:true}` or redirect to `/bedankt`) is returned **only** after the mail provider accepted the message. Any failure shows an error with the direct e-mail address and phone number.

Attachments are disabled in v1. Clients e-mail drawings to bahri@elektratel.com.

## Choose a mail provider (`MAIL_PROVIDER`)
### Option A — Microsoft Graph (recommended: no DNS change)
1. Microsoft Entra admin center → App registrations → New (name "elektratel-website-mail").
2. API permissions → Microsoft Graph → Application → `Mail.Send` → Grant admin consent.
3. Restrict it to one mailbox (Exchange Online PowerShell: `New-ApplicationAccessPolicy -AccessRight RestrictAccess -AppId <id> -PolicyScopeGroupId <mail-enabled security group containing only the sending mailbox>`).
4. Create a client secret (expiry max 24 months; put a reminder in the agenda).
5. `wrangler secret put GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`; set `MAIL_PROVIDER=graph`, `MAIL_FROM=<that mailbox>`.
This is a Microsoft 365 tenant change → needs approval.

### Option B — Cloudflare Email Service
Requires the domain on Cloudflare DNS (i.e. after go-live). Free plan: only to verified destination addresses (fine for `bahri@elektratel.com`).
**Warning:** onboarding adds `_dmarc` with `p=reject` if no DMARC record exists. elektratel.com has no DKIM for Microsoft 365 yet, so `p=reject` could block legitimate Microsoft mail. Add DKIM + `v=DMARC1; p=none` first (pending approval since 2026-12-02).

## Test
`npm test` covers 15 scenarios (valid, invalid fields, header injection, Turnstile failure, provider failure, attachments, origin, rate limit, no-JS redirects). After deployment, send one real test from each form and confirm it arrives.
