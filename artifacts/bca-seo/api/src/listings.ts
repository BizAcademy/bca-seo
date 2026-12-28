import { select, selectOne } from './db.js';
import { mapEmbedUrl } from './maps.js';
import { publicUrl } from './uploads.js';
import type { Kind, Status } from './validation.js';

export interface ListingRow {
  id: string;
  owner_id: string;
  owner_name: string;
  kind: Kind;
  title: string;
  description: string;
  profession: string | null;
  experience_years: number | null;
  education_level: string | null;
  cv_path: string | null;
  portfolio_url: string | null;
  country: string;
  city: string;
  district: string | null;
  whatsapp: string;
  price: number | null;
  price_unit: string | null;
  status: Status;
  reject_reason: string | null;
  created_at: Date;
  updated_at: Date;
}

interface MediaRow {
  id: string;
  listing_id: string;
  type: 'image' | 'video';
  path: string;
  position: number;
}

export const LISTING_COLUMNS = `
  l.id, l.owner_id, u.full_name AS owner_name, l.kind, l.title, l.description,
  l.profession, l.experience_years, l.education_level, l.cv_path, l.portfolio_url,
  l.country, l.city, l.district, l.whatsapp, l.price, l.price_unit,
  l.status, l.reject_reason, l.created_at, l.updated_at`;

export const LISTING_FROM = 'FROM listings l JOIN users u ON u.id = l.owner_id';

/** Mots du langage courant associés à chaque catégorie, pour la recherche. */
const KIND_KEYWORDS: Record<Kind, string[]> = {
  professionnel: ['professionnel', 'pro', 'metier', 'prestataire', 'freelance', 'artisan'],
  logement: ['logement', 'appartement', 'appart', 'maison', 'studio', 'chambre', 'villa', 'location', 'louer'],
  hotel: ['hotel', 'hebergement', 'auberge', 'motel', 'residence'],
  restaurant: ['restaurant', 'resto', 'maquis', 'snack', 'cuisine', 'manger'],
  piscine: ['piscine', 'baignade', 'natation'],
  ecole: ['ecole', 'college', 'lycee', 'universite', 'formation', 'cours', 'creche'],
  autre: [],
};

function normalize(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

function escapeLike(word: string): string {
  return word.replace(/[\\%_]/g, (c) => `\\${c}`);
}

const LISTING_TEXT = `l.title, l.profession, l.description, l.country, l.city, l.district, l.education_level`;
const HAYSTACKS = {
  // Recherche publique : uniquement le contenu de l'annonce.
  public: `CONCAT_WS(' ', ${LISTING_TEXT})`,
  // Annuaire des contacts : on cherche aussi par nom de la personne.
  directory: `CONCAT_WS(' ', ${LISTING_TEXT}, u.full_name)`,
  // Administration : nom et e-mail de l'auteur en plus.
  admin: `CONCAT_WS(' ', ${LISTING_TEXT}, u.full_name, u.email)`,
} as const;

/**
 * Construit la condition SQL de recherche : chaque mot saisi doit se trouver
 * dans le texte de l'annonce OU correspondre à sa catégorie.
 */
export function keywordCondition(
  q: string,
  scope: keyof typeof HAYSTACKS = 'public',
): { sql: string; params: unknown[] } {
  const haystack = HAYSTACKS[scope];
  const words = q
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0)
    .slice(0, 8);
  if (words.length === 0) return { sql: '1 = 1', params: [] };

  const parts: string[] = [];
  const params: unknown[] = [];
  for (const word of words) {
    const plain = normalize(word);
    const kinds = (Object.keys(KIND_KEYWORDS) as Kind[]).filter((k) =>
      KIND_KEYWORDS[k].some((kw) => kw.startsWith(plain) && plain.length >= 3),
    );
    params.push(`%${escapeLike(word)}%`);
    if (kinds.length > 0) {
      parts.push(`(${haystack} LIKE ? OR l.kind IN (?))`);
      params.push(kinds);
    } else {
      parts.push(`${haystack} LIKE ?`);
    }
  }
  return { sql: parts.join(' AND '), params };
}

async function mediaFor(ids: string[]): Promise<Map<string, MediaRow[]>> {
  const map = new Map<string, MediaRow[]>();
  if (ids.length === 0) return map;
  const rows = await select<MediaRow>(
    'SELECT id, listing_id, type, path, position FROM listing_media WHERE listing_id IN (?) ORDER BY position, created_at',
    [ids],
  );
  for (const row of rows) {
    const list = map.get(row.listing_id) ?? [];
    list.push(row);
    map.set(row.listing_id, list);
  }
  return map;
}

/**
 * Photo de profil des auteurs. Si la colonne photo_path n'existe pas encore en base,
 * les annonces restent consultables, simplement sans photo de profil.
 */
async function photosFor(ownerIds: string[]): Promise<Map<string, string>> {
  if (ownerIds.length === 0) return new Map();
  try {
    const rows = await select<{ id: string; photo_path: string }>(
      'SELECT id, photo_path FROM users WHERE id IN (?) AND photo_path IS NOT NULL',
      [ownerIds],
    );
    return new Map(rows.map((r) => [r.id, r.photo_path]));
  } catch (err) {
    if ((err as { code?: string }).code !== 'ER_BAD_FIELD_ERROR') throw err;
    console.warn('Colonne users.photo_path absente : exécuter le ALTER TABLE de db/schema.sql.');
    return new Map();
  }
}

function serialize(row: ListingRow, media: MediaRow[], ownerPhoto: string | null, withPrivate: boolean) {
  const cover = media.find((m) => m.type === 'image');
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    description: row.description,
    profession: row.profession,
    experienceYears: row.experience_years,
    educationLevel: row.education_level,
    cvUrl: publicUrl(row.cv_path),
    portfolioUrl: row.portfolio_url,
    country: row.country,
    city: row.city,
    district: row.district,
    mapUrl: row.kind === 'professionnel' ? mapEmbedUrl(row) : null,
    whatsapp: row.whatsapp,
    price: row.price,
    priceUnit: row.price_unit,
    owner: { id: row.owner_id, fullName: row.owner_name, photoUrl: publicUrl(ownerPhoto) },
    coverUrl: cover ? publicUrl(cover.path) : null,
    media: media.map((m) => ({ id: m.id, type: m.type, url: publicUrl(m.path) })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    // Statut de modération : visible seulement par le propriétaire et les admins.
    ...(withPrivate ? { status: row.status, rejectReason: row.reject_reason } : {}),
  };
}

export type ListingDto = ReturnType<typeof serialize>;

export async function serializeMany(rows: ListingRow[], withPrivate: boolean): Promise<ListingDto[]> {
  const [media, photos] = await Promise.all([
    mediaFor(rows.map((r) => r.id)),
    photosFor([...new Set(rows.map((r) => r.owner_id))]),
  ]);
  return rows.map((r) => serialize(r, media.get(r.id) ?? [], photos.get(r.owner_id) ?? null, withPrivate));
}

export async function findListing(id: string): Promise<ListingRow | undefined> {
  return selectOne<ListingRow>(`SELECT ${LISTING_COLUMNS} ${LISTING_FROM} WHERE l.id = ?`, [id]);
}
