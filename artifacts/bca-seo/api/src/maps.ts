import { config } from './config.js';

interface Place {
  district: string | null;
  city: string;
  country: string;
}

/**
 * Adresse de la carte Google Maps (Maps Embed API) centrée sur le quartier, ou sur la
 * ville s'il n'est pas renseigné. Sans clé configurée : null, la fiche garde le lien.
 */
export function mapEmbedUrl({ district, city, country }: Place): string | null {
  if (!config.mapsEmbedKey) return null;
  const params = new URLSearchParams({
    key: config.mapsEmbedKey,
    q: [district, city, country].filter(Boolean).join(', '),
    language: 'fr',
  });
  return `https://www.google.com/maps/embed/v1/place?${params}`;
}
