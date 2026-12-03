import { useEffect, useState } from 'react';

import { api, fileForm, type PickedFile } from './api';

/** Pages d'accueil, dans l'ordre (mêmes clés que l'API). */
export const WELCOME_KEYS = ['bienvenue', 'professionnels', 'lieux', 'whatsapp', 'connexion'] as const;
export type WelcomeKey = (typeof WELCOME_KEYS)[number];

/** URL de l'image choisie par un administrateur, ou null pour l'illustration intégrée. */
export type WelcomeImages = Record<WelcomeKey, string | null>;

const NO_IMAGES = Object.fromEntries(WELCOME_KEYS.map((k) => [k, null])) as WelcomeImages;

/** Images des pages d'accueil ; null pendant le chargement. En cas d'erreur : illustrations intégrées. */
export function useWelcomeImages(): WelcomeImages | null {
  const [images, setImages] = useState<WelcomeImages | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetchWelcomeImages(ctrl.signal)
      .then(setImages)
      .catch(() => {
        if (!ctrl.signal.aborted) setImages(NO_IMAGES);
      });
    return () => ctrl.abort();
  }, []);
  return images;
}

export async function fetchWelcomeImages(signal?: AbortSignal): Promise<WelcomeImages> {
  const res = await api<{ images: WelcomeImages }>('/welcome', { signal });
  return { ...NO_IMAGES, ...res.images };
}

export async function setWelcomeImage(key: WelcomeKey, file: PickedFile): Promise<WelcomeImages> {
  const res = await api<{ images: WelcomeImages }>(`/admin/welcome/${key}/image`, {
    method: 'PUT',
    form: fileForm(file),
  });
  return res.images;
}

export async function removeWelcomeImage(key: WelcomeKey): Promise<WelcomeImages> {
  const res = await api<{ images: WelcomeImages }>(`/admin/welcome/${key}/image`, { method: 'DELETE' });
  return res.images;
}
