// Run: npm test  (bundles worker/index.ts with esbuild, mocks Turnstile + mail provider)
import { build } from 'esbuild';
import assert from 'node:assert/strict';
await build({ entryPoints: ['worker/index.ts'], bundle: true, format: 'esm', outfile: '.tmp/worker.mjs', logLevel: 'error' });
const worker = (await import(new URL('../.tmp/worker.mjs', import.meta.url))).default;

let sent = [];
let turnstileOk = true;
let graphStatus = 202;
globalThis.fetch = async (url, init) => {
  url = String(url);
  if (url.includes('turnstile')) return new Response(JSON.stringify({ success: turnstileOk }));
  if (url.includes('oauth2')) return new Response(JSON.stringify({ access_token: 't' }));
  if (url.includes('sendMail')) { sent.push(JSON.parse(init.body)); return new Response(null, { status: graphStatus }); }
  throw new Error('unexpected fetch ' + url);
};
const env = { ASSETS: { fetch: () => new Response('asset') }, TURNSTILE_SECRET_KEY: 's', ALLOWED_ORIGINS: 'https://elektratel.com',
  MAIL_PROVIDER: 'graph', MAIL_TO: 'bahri@elektratel.com', MAIL_FROM: 'bahri@elektratel.com', GRAPH_TENANT_ID: 'x', GRAPH_CLIENT_ID: 'y', GRAPH_CLIENT_SECRET: 'z' };
let ipn = 0;
const post = (path, fields, { origin = 'https://elektratel.com', json = true, e = env } = {}) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) (Array.isArray(v) ? v : [v]).forEach((x) => fd.append(k, x));
  return worker.fetch(new Request('https://elektratel.com' + path, { method: 'POST', body: fd,
    headers: { origin, accept: json ? 'application/json' : 'text/html', 'cf-connecting-ip': '10.0.0.' + (++ipn) } }), e);
};
const contact = { naam: 'Jan Jansen', email: 'jan@example.nl', onderwerp: 'Vraag', bericht: 'Hallo <b>test</b>', privacy: 'ja', 'cf-turnstile-response': 'tok' };
const offerte = { bedrijfsnaam: 'Bouw BV', naam: 'Piet', email: 'piet@bouw.nl', telefoon: '06 12345678', projectnaam: 'Kantoor A', projectlocatie: 'Utrecht',
  diensten: ['Databekabeling', 'Patchkasten'], aansluitingen: '120', startdatum: '2027-02-01', opleverdatum: '2027-03-01', omschrijving: '120 Cat6A punten', privacy: 'ja', 'cf-turnstile-response': 'tok' };

let r, b;
// 1. valid contact -> mail sent, ok
r = await post('/api/contact', contact); b = await r.json();
assert.equal(r.status, 200); assert.equal(b.ok, true); assert.equal(sent.length, 1);
assert.ok(sent[0].message.body.content.includes('&lt;b&gt;test&lt;/b&gt;'), 'html escaped');
assert.equal(sent[0].message.replyTo[0].emailAddress.address, 'jan@example.nl');
// 2. valid offerte
r = await post('/api/offerte', offerte); assert.equal(r.status, 200); assert.equal(sent.length, 2);
assert.match(sent[1].message.subject, /Kantoor A/);
// 3. missing required + bad email -> 422 with field errors, nothing sent
r = await post('/api/offerte', { ...offerte, email: 'nope', omschrijving: '' }); b = await r.json();
assert.equal(r.status, 422); assert.ok(b.errors.email); assert.ok(b.errors.omschrijving); assert.equal(sent.length, 2);
// 4. invalid service value
r = await post('/api/offerte', { ...offerte, diensten: ['Glasvezel'] }); assert.equal(r.status, 422);
// 5. no privacy consent
r = await post('/api/contact', { ...contact, privacy: '' }); b = await r.json(); assert.equal(r.status, 422); assert.ok(b.errors.privacy);
// 6. end date before start
r = await post('/api/offerte', { ...offerte, opleverdatum: '2027-01-01' }); b = await r.json(); assert.ok(b.errors.opleverdatum);
// 7. header injection in subject
r = await post('/api/contact', { ...contact, onderwerp: 'a\r\nBcc: x@y.z' }); assert.equal(r.status, 422);
// 8. turnstile fails -> 400, nothing sent
turnstileOk = false; r = await post('/api/contact', contact); assert.equal(r.status, 400); turnstileOk = true; assert.equal(sent.length, 2);
// 9. mail provider fails -> 502, NO success
graphStatus = 500; r = await post('/api/contact', contact); b = await r.json(); assert.equal(r.status, 502); assert.equal(b.ok, false); graphStatus = 202;
// 10. not configured -> 502
r = await post('/api/contact', contact, { e: { ...env, MAIL_PROVIDER: 'none' } }); assert.equal(r.status, 502);
// 11. file attachment rejected
{ const fd = new FormData(); Object.entries(contact).forEach(([k, v]) => fd.append(k, v)); fd.append('bijlage', new Blob(['x']), 'a.exe');
  r = await worker.fetch(new Request('https://elektratel.com/api/contact', { method: 'POST', body: fd, headers: { accept: 'application/json', 'cf-connecting-ip': '10.1.1.1' } }), env);
  assert.equal(r.status, 400); }
// 12. foreign origin
r = await post('/api/contact', contact, { origin: 'https://evil.example' }); assert.equal(r.status, 403);
// 13. rate limit: 6th request from same IP within window -> 429
{ let last; for (let i = 0; i < 6; i++) { const fd = new FormData(); Object.entries(contact).forEach(([k, v]) => fd.append(k, v));
    last = await worker.fetch(new Request('https://elektratel.com/api/contact', { method: 'POST', body: fd, headers: { accept: 'application/json', 'cf-connecting-ip': '10.9.9.9' } }), env); }
  assert.equal(last.status, 429); }
// 14. no-JS success -> 303 /bedankt ; no-JS failure -> 303 error page
r = await post('/api/contact', contact, { json: false }); assert.equal(r.status, 303); assert.match(r.headers.get('location'), /\/bedankt$/);
r = await post('/api/contact', { ...contact, email: 'x' }, { json: false }); assert.match(r.headers.get('location'), /formulier-niet-verzonden/);
// 15. GET not allowed; other paths go to assets
r = await worker.fetch(new Request('https://elektratel.com/api/contact'), env); assert.equal(r.status, 405);
r = await worker.fetch(new Request('https://elektratel.com/over-ons'), env); assert.equal(await r.text(), 'asset');
console.log('worker tests: all 15 groups passed');
