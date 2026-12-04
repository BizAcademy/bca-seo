import { phoneKey } from './contact-name';
import type { ContactToSave, SaveResult } from './contacts';

export type { ContactToSave, SaveResult } from './contacts';

/**
 * Un navigateur ne peut pas écrire dans le carnet d'adresses : on télécharge
 * une fiche contact (.vcf) que le téléphone ou l'ordinateur importe à l'ouverture.
 */
export const SAVES_DIRECTLY = false;

export async function loadSavedNumbers(): Promise<Set<string> | null> {
  return null;
}

function escapeVCard(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\r?\n/g, '\\n');
}

function vcard(c: ContactToSave): string {
  const name = escapeVCard(c.name);
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:;${name};;;`,
    `FN:${name}`,
    `TEL;TYPE=CELL:${c.whatsapp}`,
    'END:VCARD',
  ].join('\r\n');
}

export async function saveContacts(
  list: ContactToSave[],
  onProgress?: (done: number, total: number) => void,
): Promise<SaveResult> {
  // Un même numéro n'est inclus qu'une fois.
  const seen = new Set<string>();
  const unique = list.filter((c) => {
    const key = phoneKey(c.whatsapp);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const content = unique.map(vcard).join('\r\n') + '\r\n';
  const blob = new Blob([content], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download =
    unique.length === 1
      ? `${unique[0]!.name.replace(/[^\p{L}\p{N} ]/gu, '').trim() || 'contact'}.vcf`
      : `contacts-bca-seo-${unique.length}.vcf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);

  onProgress?.(list.length, list.length);
  return { saved: unique.length, skipped: list.length - unique.length, allowed: true };
}
