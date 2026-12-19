// Mail delivery for form submissions. Two providers, chosen with the MAIL_PROVIDER variable.
// Nothing is stored: the submission exists only in the e-mail that reaches the Elektratel mailbox.
export interface Mail { subject: string; text: string; html: string; replyTo?: string }

export interface MailEnv {
  MAIL_PROVIDER?: 'cloudflare' | 'graph' | 'none';
  MAIL_TO: string;                 // e.g. bahri@elektratel.com (must be a verified destination for Cloudflare free plan)
  MAIL_FROM: string;               // e.g. website@elektratel.com (Cloudflare) or the M365 mailbox used to send (Graph)
  EMAIL?: { send(msg: { to: string; from: string; subject: string; text: string; html: string; replyTo?: string }): Promise<unknown> };
  GRAPH_TENANT_ID?: string;        // secrets — set with `wrangler secret put`, never in git
  GRAPH_CLIENT_ID?: string;
  GRAPH_CLIENT_SECRET?: string;
}

export class MailNotConfigured extends Error {}

export async function sendMail(env: MailEnv, mail: Mail): Promise<void> {
  const provider = env.MAIL_PROVIDER ?? 'none';
  if (provider === 'cloudflare') {
    if (!env.EMAIL) throw new MailNotConfigured('EMAIL binding missing');
    await env.EMAIL.send({ to: env.MAIL_TO, from: env.MAIL_FROM, subject: mail.subject, text: mail.text, html: mail.html, ...(mail.replyTo ? { replyTo: mail.replyTo } : {}) });
    return;
  }
  if (provider === 'graph') {
    const { GRAPH_TENANT_ID: t, GRAPH_CLIENT_ID: id, GRAPH_CLIENT_SECRET: secret } = env;
    if (!t || !id || !secret) throw new MailNotConfigured('Graph secrets missing');
    const tokenRes = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(t)}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials', scope: 'https://graph.microsoft.com/.default' }),
    });
    if (!tokenRes.ok) throw new Error(`Graph token ${tokenRes.status}`);
    const { access_token } = (await tokenRes.json()) as { access_token: string };
    const res = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env.MAIL_FROM)}/sendMail`, {
      method: 'POST',
      headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        message: {
          subject: mail.subject,
          body: { contentType: 'HTML', content: mail.html },
          toRecipients: [{ emailAddress: { address: env.MAIL_TO } }],
          ...(mail.replyTo ? { replyTo: [{ emailAddress: { address: mail.replyTo } }] } : {}),
        },
        saveToSentItems: false,
      }),
    });
    if (res.status !== 202) throw new Error(`Graph sendMail ${res.status}`);
    return;
  }
  throw new MailNotConfigured('MAIL_PROVIDER not set');
}
