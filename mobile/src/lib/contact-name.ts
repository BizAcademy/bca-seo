import { kindInfo } from './kinds';
import type { DirectoryEntry } from './types';

const SUFFIX = 'BCA SEO';

function plain(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/** Métier pour un professionnel, catégorie pour un établissement (titre pour « Autre »). */
export function entryLabel(e: Pick<DirectoryEntry, 'kind' | 'profession' | 'title'>): string {
  if (e.kind === 'professionnel') return e.profession ?? kindInfo(e.kind).label;
  if (e.kind === 'autre') return e.title;
  return kindInfo(e.kind).label;
}

/**
 * Nom enregistré dans le téléphone : NOM + MÉTIER (ou catégorie) + BCA SEO, en majuscules.
 * Ex. « JEAN DUPONT ÉLECTRICIEN BCA SEO ». Le métier n'est pas répété s'il est déjà dans le nom.
 */
export function contactName(e: Pick<DirectoryEntry, 'fullName' | 'kind' | 'profession' | 'title'>): string {
  const name = e.fullName.trim();
  const label = entryLabel(e).trim();
  const parts = plain(name).includes(plain(label)) ? [name] : [name, label];
  return `${parts.join(' ')} ${SUFFIX}`.replace(/\s+/g, ' ').toLocaleUpperCase('fr-FR');
}

/** Clé de comparaison d'un numéro : ses 9 derniers chiffres (ignore indicatif et espaces). */
export function phoneKey(number: string): string {
  return number.replace(/\D/g, '').slice(-9);
}
