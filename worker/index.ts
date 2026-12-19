/**
 * Elektratel website Worker.
 * - Static pages are served by Cloudflare Workers static assets (dist/). This script only runs for /api/*.
 * - POST /api/offerte and /api/contact: origin check, size limit, honeypot, Turnstile, rate limit,
 *   server-side validation, then e-mail to the Elektratel mailbox. No data is stored.
 * - Success is reported ONLY after the mail provider accepted the message.
 */
import { validate, escapeHtml, SPECS, type FormKind } from './validation';
import { sendMail, MailNotConfigured, type MailEnv } from './mailer';

interface Env extends MailEnv {
  ASSETS: Fetcher;
  TURNSTILE_SECRET_KEY: string;
  ALLOWED_ORIGINS: string;          // comma separated, e.g. "https://elektratel.com,https://www.elektratel.com"
  RATE_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
}

const MAX_BODY = 64 * 1024;
const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'cache-control': 'no-store',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...SECURITY_HEADERS } });

// Fallback limiter per isolate when no Rate Limiting binding is configured (best effort only).
const hits = new Map<string, number[]>();
function localLimit(key: string, limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length <= limit;
}

async function verifyTurnstile(secret: string, token: string, ip: string): Promise<boolean> {
  if (!token || !secret) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  if (!res.ok) return false;
  const out = (await res.json()) as { success: boolean };
  return out.success === true;
}

function buildMail(kind: FormKind, data: Record<string, string>) {
  const spec = SPECS[kind];
  const rows = Object.entries(spec)
    .filter(([k]) => k !== 'privacy')
    .map(([k, f]) => [f.label, data[k] ?? '—'] as const);
  const subject = kind === 'offerte'
    ? `Offerteaanvraag website: ${data.projectnaam} – ${data.bedrijfsnaam}`
    : `Contactformulier website: ${data.onderwerp}`;
  const received = new Date().toISOString();
  const text = rows.map(([l, v]) => `${l}: ${v}`).join('\n') + `\n\nOntvangen: ${received}\nBron: elektratel.com (${kind})`;
  const html = `<h2>${escapeHtml(subject)}</h2><table cellpadding="6" style="border-collapse:collapse">` +
    rows.map(([l, v]) => `<tr><th align="left" valign="top" style="border-bottom:1px solid #ddd">${escapeHtml(l)}</th><td style="border-bottom:1px solid #ddd;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`).join('') +
    `</table><p style="color:#666">Ontvangen: ${received} · Bron: elektratel.com (${kind}). Behandel deze gegevens vertrouwelijk.</p>`;
  // Machine-readable record for later import into the administration system (see docs/INTEGRATION.md).
  const record = { type: kind === 'offerte' ? 'lead.quote_request' : 'lead.contact', receivedAt: received, source: 'website', fields: data };
  return { subject: subject.slice(0, 200), text: `${text}\n\n--- JSON ---\n${JSON.stringify(record)}`, html, replyTo: data.email };
}

async function handleForm(kind: FormKind, request: Request, env: Env): Promise<Response> {
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json');
  const fail = (status: number, message: string, errors?: Record<string, string>) =>
    wantsJson ? json(status, { ok: false, message, errors })
              : Response.redirect(new URL(`/formulier-niet-verzonden?f=${kind}`, request.url).toString(), 303);

  const origin = request.headers.get('origin');
  const allowed = (env.ALLOWED_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const self = new URL(request.url).origin;
  if (origin && origin !== self && !allowed.includes(origin)) return fail(403, 'Verzoek geweigerd.');

  const len = Number(request.headers.get('content-length') ?? '0');
  if (len > MAX_BODY) return fail(413, 'Uw bericht is te groot.');
  const ct = request.headers.get('content-type') ?? '';
  if (!ct.startsWith('multipart/form-data') && !ct.startsWith('application/x-www-form-urlencoded')) return fail(415, 'Ongeldig formulier.');

  const ip = request.headers.get('cf-connecting-ip') ?? '0.0.0.0';
  const limited = env.RATE_LIMITER ? !(await env.RATE_LIMITER.limit({ key: `${kind}:${ip}` })).success : !localLimit(`${kind}:${ip}`);
  if (limited) return fail(429, 'U heeft te veel aanvragen verstuurd. Probeer het later opnieuw of mail ons direct.');

  let form: FormData;
  try { form = await request.formData(); } catch { return fail(400, 'Ongeldig formulier.'); }
  if (form.getAll('bijlage').length || [...form.values()].some((v) => typeof v !== 'string')) return fail(400, 'Bijlagen worden via dit formulier niet geaccepteerd.');

  // Honeypot: bots fill the hidden field. Pretend nothing happened, send nothing.
  if (String(form.get('website') ?? '') !== '') return wantsJson ? json(200, { ok: true }) : Response.redirect(new URL('/bedankt', request.url).toString(), 303);

  const human = await verifyTurnstile(env.TURNSTILE_SECRET_KEY, String(form.get('cf-turnstile-response') ?? ''), ip);
  if (!human) return fail(400, 'De spamcontrole is niet gelukt. Vernieuw de pagina en probeer het opnieuw.');

  const result = validate(kind, form);
  if (!result.ok) return fail(422, 'Controleer de gemarkeerde velden.', result.errors);

  try {
    await sendMail(env, buildMail(kind, result.data));
  } catch (err) {
    console.error('mail failed', err instanceof MailNotConfigured ? 'not configured' : String(err));
    return fail(502, 'Uw bericht kon niet worden verzonden.');
  }
  return wantsJson ? json(200, { ok: true }) : Response.redirect(new URL('/bedankt', request.url).toString(), 303);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/offerte' || pathname === '/api/contact') {
      if (request.method !== 'POST') return json(405, { ok: false, message: 'Method not allowed' });
      return handleForm(pathname === '/api/offerte' ? 'offerte' : 'contact', request, env);
    }
    if (pathname.startsWith('/api/')) return json(404, { ok: false });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
