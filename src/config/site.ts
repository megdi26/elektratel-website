/**
 * Company-specific data. This is the ONLY place where verified company details live.
 * Every page, the footer, the structured data and the forms read from here.
 * Source of each value: live site footer (2026-12-19) and project memory.
 */
export const company = {
  legalName: 'Elektratel B.V.',
  shortName: 'Elektratel',
  url: 'https://elektratel.com',
  email: 'bahri@elektratel.com',
  phoneDisplay: '06 46 99 75 96',
  phoneE164: '+31646997596',
  kvk: '99037491',
  vat: 'NL868761345B01',
  address: {
    street: 'Marnixlaan 126',
    postalCode: '3552 HH',
    city: 'Utrecht',
    country: 'NL',
  },
  areaServed: 'Nederland',
  logo: '/img/elektratel-logo.png',
  ogImage: '/img/og-elektratel.jpg',
  locale: 'nl_NL',
  lang: 'nl',
} as const;

/** Main navigation. "Diensten" gets a dropdown built from data/services.ts. */
export const mainNav = [
  { label: 'Home', href: '/' },
  { label: 'Over ons', href: '/over-ons' },
  { label: 'Diensten', href: '/diensten', dropdown: true },
  { label: 'Projecten & Ervaring', href: '/projecten-en-ervaring' },
  { label: 'Kwaliteit & Veiligheid', href: '/kwaliteit-en-veiligheid' },
  { label: 'Contact', href: '/contact' },
] as const;

export const footerNav = [
  { label: 'Over ons', href: '/over-ons' },
  { label: 'Onze werkwijze', href: '/werkwijze' },
  { label: 'Projecten & Ervaring', href: '/projecten-en-ervaring' },
  { label: 'Kwaliteit & Veiligheid', href: '/kwaliteit-en-veiligheid' },
  { label: 'Offerte aanvragen', href: '/offerte-aanvragen' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacyverklaring', href: '/privacyverklaring' },
] as const;
