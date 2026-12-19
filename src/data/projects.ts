/**
 * Project portfolio — UNPUBLISHED STRUCTURE.
 * Add only verified projects. An entry is shown on the site ONLY when `publish` is true
 * AND `referencePermission` is true. Nothing here is invented: the list starts empty.
 */
export interface Project {
  id: string;
  name: string;
  city: string;
  year: number;
  clientOrContractor?: string;          // shown only if referencePermission === true
  category: 'databekabeling' | 'netwerkinfrastructuur' | 'patchkasten' | 'metingen'
          | 'brandmeld' | 'beveiliging' | 'toegangscontrole' | 'netwerkrenovatie';
  scope: string;
  dataConnections?: number;
  patchCabinets?: number;
  cableTypes?: string[];                // e.g. ['Cat6A U/FTP']
  measurement?: string;
  foundersContribution: string;
  photos?: { src: string; alt: string; ownPhoto: boolean; permission: boolean }[];
  status: 'afgerond' | 'in uitvoering';  // 'afgerond' only when completion is confirmed
  referencePermission: boolean;
  contractingEntity: string;            // who held the contract
  performedBy: 'oprichters-als-zzp' | 'elektratel-bv';
  publish: boolean;
}

export const projects: Project[] = [];

export const publishedProjects = () =>
  projects.filter((p) => p.publish && p.referencePermission);
