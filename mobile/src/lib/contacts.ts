import { Contact, ContactField, getPermissionsAsync, requestPermissionsAsync } from 'expo-contacts';

import { phoneKey } from './contact-name';

export interface ContactToSave {
  name: string;
  whatsapp: string;
}

export interface SaveResult {
  saved: number;
  skipped: number;
  /** Faux si l'utilisateur a refusé l'accès aux contacts. */
  allowed: boolean;
}

/** Sur téléphone, les numéros sont écrits directement dans le carnet d'adresses. */
export const SAVES_DIRECTLY = true;

async function existingNumbers(): Promise<Set<string>> {
  const all = await Contact.getAllDetails([ContactField.PHONES] as const);
  const keys = new Set<string>();
  for (const c of all) {
    for (const p of c.phones ?? []) {
      if (p.number) keys.add(phoneKey(p.number));
    }
  }
  return keys;
}

/**
 * Numéros déjà présents dans le téléphone, si l'accès a déjà été accordé.
 * Ne demande jamais l'autorisation (renvoie null sinon).
 */
export async function loadSavedNumbers(): Promise<Set<string> | null> {
  const permission = await getPermissionsAsync();
  if (!permission.granted) return null;
  return existingNumbers();
}

/** Enregistre les contacts, en sautant les numéros déjà présents dans le téléphone. */
export async function saveContacts(
  list: ContactToSave[],
  onProgress?: (done: number, total: number) => void,
): Promise<SaveResult> {
  const permission = await requestPermissionsAsync();
  if (!permission.granted) return { saved: 0, skipped: 0, allowed: false };

  const known = await existingNumbers();
  let saved = 0;
  let skipped = 0;
  for (const [i, item] of list.entries()) {
    const key = phoneKey(item.whatsapp);
    if (known.has(key)) {
      skipped++;
    } else {
      await Contact.create({
        givenName: item.name,
        phones: [{ label: 'mobile', number: item.whatsapp }],
      });
      known.add(key);
      saved++;
    }
    onProgress?.(i + 1, list.length);
  }
  return { saved, skipped, allowed: true };
}
