// Server-side validation for the website forms. Pure functions, unit-testable.
export const SERVICES = [
  'Databekabeling', 'Netwerkinfrastructuur', 'Patchkasten', 'Metingen en certificering',
  'Brandmeldbekabeling', 'Beveiligingsbekabeling', 'Toegangscontrole', 'Netwerkrenovatie', 'Anders',
] as const;

export type FormKind = 'offerte' | 'contact';
export interface FieldSpec { label: string; required: boolean; max: number; type?: 'email' | 'phone' | 'date' | 'int' | 'services' | 'consent' }

export const SPECS: Record<FormKind, Record<string, FieldSpec>> = {
  offerte: {
    bedrijfsnaam: { label: 'Bedrijfsnaam', required: true, max: 120 },
    naam: { label: 'Naam contactpersoon', required: true, max: 120 },
    email: { label: 'E-mailadres', required: true, max: 160, type: 'email' },
    telefoon: { label: 'Telefoonnummer', required: true, max: 30, type: 'phone' },
    projectnaam: { label: 'Projectnaam', required: true, max: 160 },
    projectlocatie: { label: 'Projectlocatie', required: true, max: 160 },
    diensten: { label: 'Gewenste dienstverlening', required: true, max: 400, type: 'services' },
    aansluitingen: { label: 'Geschat aantal aansluitingen', required: false, max: 6, type: 'int' },
    startdatum: { label: 'Gewenste startdatum', required: true, max: 10, type: 'date' },
    opleverdatum: { label: 'Gewenste opleverdatum', required: false, max: 10, type: 'date' },
    omschrijving: { label: 'Omschrijving van de werkzaamheden', required: true, max: 5000 },
    privacy: { label: 'Privacyverklaring', required: true, max: 3, type: 'consent' },
  },
  contact: {
    naam: { label: 'Naam', required: true, max: 120 },
    bedrijfsnaam: { label: 'Bedrijfsnaam', required: false, max: 120 },
    email: { label: 'E-mailadres', required: true, max: 160, type: 'email' },
    telefoon: { label: 'Telefoonnummer', required: false, max: 30, type: 'phone' },
    onderwerp: { label: 'Onderwerp', required: true, max: 160 },
    bericht: { label: 'Bericht', required: true, max: 5000 },
    privacy: { label: 'Privacyverklaring', required: true, max: 3, type: 'consent' },
  },
};

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
const PHONE_RE = /^\+?[0-9 ()\-]{8,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Strip control characters (except newline/tab) — prevents header injection and odd output.
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();

export interface Result { ok: boolean; data: Record<string, string>; errors: Record<string, string> }

export function validate(kind: FormKind, form: FormData): Result {
  const spec = SPECS[kind];
  const data: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const [name, f] of Object.entries(spec)) {
    let value: string;
    if (f.type === 'services') {
      const picked = form.getAll(name).map((v) => clean(String(v)));
      const valid = picked.filter((p) => (SERVICES as readonly string[]).includes(p));
      if (valid.length !== picked.length) { errors[name] = 'Ongeldige keuze.'; continue; }
      value = valid.join(', ');
    } else {
      value = clean(String(form.get(name) ?? ''));
    }
    if (!value) {
      if (f.required) errors[name] = f.type === 'consent' ? 'Ga akkoord met de privacyverklaring om te versturen.' : `Vul ${f.label.toLowerCase()} in.`;
      continue;
    }
    if (value.length > f.max) { errors[name] = `Maximaal ${f.max} tekens.`; continue; }
    if (f.type !== 'services' && f.max <= 160 && /[\r\n]/.test(value)) { errors[name] = 'Gebruik één regel.'; continue; }
    if (f.type === 'email' && !EMAIL_RE.test(value)) errors[name] = 'Vul een geldig e-mailadres in.';
    if (f.type === 'phone' && !PHONE_RE.test(value)) errors[name] = 'Vul een geldig telefoonnummer in.';
    if (f.type === 'int' && !/^\d{1,6}$/.test(value)) errors[name] = 'Vul een getal in.';
    if (f.type === 'date' && (!DATE_RE.test(value) || isNaN(Date.parse(value)))) errors[name] = 'Vul een geldige datum in.';
    if (f.type === 'consent' && value !== 'ja') errors[name] = 'Ga akkoord met de privacyverklaring om te versturen.';
    data[name] = value;
  }
  if (kind === 'offerte' && data.startdatum && data.opleverdatum && data.opleverdatum < data.startdatum) {
    errors.opleverdatum = 'De opleverdatum ligt vóór de startdatum.';
  }
  return { ok: Object.keys(errors).length === 0, data, errors };
}

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
