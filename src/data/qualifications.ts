/**
 * Qualifications — UNPUBLISHED STRUCTURE.
 * Keep the four kinds strictly apart. A personal certificate never implies a company certification.
 * Shown only when `verified` and `publish` are both true. No logos or documents without authorization.
 */
export interface Qualification {
  id: string;
  kind: 'persoonlijk-vakbekwaamheid' | 'veiligheidstraining' | 'technische-training' | 'bedrijfscertificering';
  name: string;           // e.g. 'VCA Basis'
  holder: string;         // person name, or 'Elektratel B.V.' only for a real company certificate
  issuer?: string;
  validUntil?: string;    // ISO date
  verified: boolean;
  publish: boolean;
}

export const qualifications: Qualification[] = [];

export const publishedQualifications = () =>
  qualifications.filter((q) => q.verified && q.publish);
