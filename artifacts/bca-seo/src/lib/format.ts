import type { Listing } from './types';

const numberFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

export function formatPrice(price: number | null, unit: string | null): string | null {
  if (price === null) return null;
  return `${numberFmt.format(price)}${unit ? ` ${unit}` : ''}`;
}

export function formatPlace(l: Pick<Listing, 'district' | 'city' | 'country'>): string {
  return [l.district, l.city, l.country].filter(Boolean).join(', ');
}

/** Ouvre Google Maps (application ou site) sur un lieu. Ne demande aucune clé. */
export function mapsLink(place: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}

export function formatPhone(international: string): string {
  // +237690000000 -> +237 690 00 00 00 (lisible, sans changer le numéro)
  const m = /^\+(\d{1,3})(\d+)$/.exec(international);
  if (!m) return international;
  const rest = m[2]!.replace(/(\d{3})(\d{2})(\d{2})(\d{2})(\d*)/, '$1 $2 $3 $4 $5').trim();
  return `+${m[1]} ${rest}`;
}

export function whatsappLink(international: string, message: string): string {
  const digits = international.replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/** Initiales d'un nom (deux lettres au plus) : « Jean Kamga » -> « JK ». */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function years(n: number): string {
  return n <= 1 ? `${n} an` : `${n} ans`;
}

/** Convertit un champ texte en nombre, ou null si vide. NaN si invalide. */
export function parseNumber(text: string): number | null {
  const cleaned = text.replace(/\s/g, '').replace(',', '.');
  if (cleaned === '') return null;
  return /^\d+(\.\d+)?$/.test(cleaned) ? Number(cleaned) : Number.NaN;
}
