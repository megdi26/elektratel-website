/**
 * Services shown in the menu, on /diensten and in the footer.
 * To add a service: add an entry here and create src/pages/diensten/<slug>.astro.
 */
export type IconName =
  | 'cable' | 'network' | 'rack' | 'meter' | 'fire' | 'camera' | 'access' | 'renovate';

export interface Service {
  slug: string;
  title: string;      // menu + card title
  summary: string;    // card text (approved Dutch content, page 3)
  icon: IconName;
}

export const services: Service[] = [
  { slug: 'databekabeling', title: 'Databekabeling', icon: 'cable',
    summary: 'Aanleggen, monteren, afwerken en labelen van gestructureerde databekabeling voor zakelijke en technische omgevingen.' },
  { slug: 'netwerkinfrastructuur', title: 'Netwerkinfrastructuur', icon: 'network',
    summary: 'Realisatie en uitbreiding van fysieke netwerkinfrastructuur voor nieuwbouw, renovatie en bestaande gebouwen.' },
  { slug: 'patchkasten', title: 'Patchkasten', icon: 'rack',
    summary: 'Montage, inrichting en overzichtelijke afwerking van patchkasten en netwerkverdelers.' },
  { slug: 'netwerkmetingen-en-certificering', title: 'Metingen en certificering', icon: 'meter',
    summary: 'Uitvoeren van kabelmetingen en documenteren van meetresultaten volgens de afgesproken projectspecificaties.' },
  { slug: 'brandmeldbekabeling', title: 'Brandmeldbekabeling', icon: 'fire',
    summary: 'Aanleggen van bekabeling ten behoeve van brandmeldinstallaties volgens de aangeleverde technische voorschriften.' },
  { slug: 'beveiligingsbekabeling', title: 'Beveiligingsbekabeling', icon: 'camera',
    summary: 'Realisatie van bekabelingsinfrastructuur voor beveiligingssystemen en cameratoepassingen.' },
  { slug: 'bekabeling-toegangscontrole', title: 'Toegangscontrole', icon: 'access',
    summary: 'Aanleggen van technische bekabeling voor toegangscontrolesystemen.' },
  { slug: 'netwerkrenovatie', title: 'Netwerkrenovatie', icon: 'renovate',
    summary: 'Vernieuwen, opschonen en opnieuw labelen van bestaande bekabeling en patchkasten.' },
];

export const serviceHref = (s: Service) => `/diensten/${s.slug}`;
