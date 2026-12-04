/**
 * Lien du groupe ou de la communauté WhatsApp BCA SEO (bouton « Rejoindre la communauté »).
 * À définir dans mobile/.env : EXPO_PUBLIC_COMMUNITY_URL=https://chat.whatsapp.com/...
 * Sans lien valide, le bouton n'est pas affiché.
 */
function httpsUrl(value: string | undefined): string | null {
  const url = value?.trim();
  return url && /^https:\/\/\S+$/.test(url) ? url : null;
}

export const COMMUNITY_URL = httpsUrl(process.env.EXPO_PUBLIC_COMMUNITY_URL);
