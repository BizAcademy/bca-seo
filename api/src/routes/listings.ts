import { randomUUID } from 'node:crypto';

import { Router, type Request } from 'express';

import { currentUser, requireAuth, type AuthUser } from '../auth.js';
import { exec, select, selectOne } from '../db.js';
import { forbidden, HttpError, notFound } from '../errors.js';
import {
  findListing,
  keywordCondition,
  LISTING_COLUMNS,
  LISTING_FROM,
  serializeMany,
  type ListingRow,
} from '../listings.js';
import {
  cvUpload,
  MAX_IMAGE_BYTES,
  mediaKind,
  mediaUpload,
  relativePath,
  removeFile,
} from '../uploads.js';
import { idSchema, listingSchema, searchSchema, type ListingInput } from '../validation.js';

const PAGE_SIZE = 20;
const MAX_MEDIA_PER_LISTING = 15;

export const listingsRouter = Router();

const canManage = (user: AuthUser | undefined, row: ListingRow) =>
  !!user && (user.role === 'admin' || user.id === row.owner_id);

async function loadManageable(req: Request): Promise<ListingRow> {
  const row = await findListing(idSchema.parse(req.params.id));
  if (!row) throw notFound('Annonce');
  if (!canManage(currentUser(req), row)) throw forbidden();
  return row;
}

function listingValues(input: ListingInput) {
  return [
    input.kind,
    input.title,
    input.description,
    input.kind === 'professionnel' ? input.profession : null,
    input.kind === 'professionnel' ? input.experienceYears : null,
    input.kind === 'professionnel' ? input.educationLevel : null,
    input.portfolioUrl,
    input.country,
    input.city,
    input.district,
    input.whatsapp,
    input.price,
    input.priceUnit,
  ];
}

// --- Recherche publique ------------------------------------------------------

// Toute l'application est réservée aux membres connectés, recherche comprise.
listingsRouter.get('/listings', requireAuth, async (req, res) => {
  const { q, kind, page } = searchSchema.parse(req.query);
  const search = keywordCondition(q);
  const params: unknown[] = [...search.params];
  let where = `l.status = 'approved' AND u.is_banned = 0 AND ${search.sql}`;
  if (kind) {
    where += ' AND l.kind = ?';
    params.push(kind);
  }
  const rows = await select<ListingRow>(
    `SELECT ${LISTING_COLUMNS} ${LISTING_FROM} WHERE ${where}
     ORDER BY l.created_at DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  const hasMore = rows.length > PAGE_SIZE;
  res.json({ items: await serializeMany(rows.slice(0, PAGE_SIZE), false), hasMore, page });
});

listingsRouter.get('/listings/:id', requireAuth, async (req, res) => {
  const row = await findListing(idSchema.parse(req.params.id));
  if (!row) throw notFound('Annonce');

  const manageable = canManage(req.user, row);
  if (!manageable) {
    const owner = await selectOne<{ is_banned: number }>('SELECT is_banned FROM users WHERE id = ?', [
      row.owner_id,
    ]);
    if (row.status !== 'approved' || owner?.is_banned) throw notFound('Annonce');
  }
  const [item] = await serializeMany([row], manageable);
  res.json({ item });
});

// --- Annonces de l'utilisateur connecté --------------------------------------

listingsRouter.get('/me/listings', requireAuth, async (req, res) => {
  const rows = await select<ListingRow>(
    `SELECT ${LISTING_COLUMNS} ${LISTING_FROM} WHERE l.owner_id = ? ORDER BY l.updated_at DESC`,
    [currentUser(req).id],
  );
  res.json({ items: await serializeMany(rows, true) });
});

listingsRouter.post('/listings', requireAuth, async (req, res) => {
  const input = listingSchema.parse(req.body);
  const id = randomUUID();
  await exec(
    `INSERT INTO listings (id, owner_id, kind, title, description, profession, experience_years,
       education_level, portfolio_url, country, city, district, whatsapp, price, price_unit, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [id, currentUser(req).id, ...listingValues(input)],
  );
  const row = await findListing(id);
  if (!row) throw new HttpError(500, "Création de l'annonce impossible.");
  const [item] = await serializeMany([row], true);
  res.status(201).json({ item });
});

listingsRouter.put('/listings/:id', requireAuth, async (req, res) => {
  const row = await loadManageable(req);
  const input = listingSchema.parse(req.body);
  const user = currentUser(req);
  // Une modification par le propriétaire repasse l'annonce en validation.
  const status = user.role === 'admin' ? row.status : 'pending';
  await exec(
    `UPDATE listings SET kind = ?, title = ?, description = ?, profession = ?, experience_years = ?,
       education_level = ?, portfolio_url = ?, country = ?, city = ?, district = ?, whatsapp = ?,
       price = ?, price_unit = ?, status = ?, reject_reason = ?
     WHERE id = ?`,
    [...listingValues(input), status, status === 'rejected' ? row.reject_reason : null, row.id],
  );
  const updated = await findListing(row.id);
  if (!updated) throw notFound('Annonce');
  const [item] = await serializeMany([updated], true);
  res.json({ item });
});

listingsRouter.delete('/listings/:id', requireAuth, async (req, res) => {
  const row = await loadManageable(req);
  const media = await select<{ path: string }>('SELECT path FROM listing_media WHERE listing_id = ?', [
    row.id,
  ]);
  await exec('DELETE FROM listings WHERE id = ?', [row.id]);
  await Promise.all([...media.map((m) => removeFile(m.path)), removeFile(row.cv_path)]);
  res.status(204).end();
});

// --- Photos, vidéos et CV ----------------------------------------------------

listingsRouter.post('/listings/:id/media', requireAuth, async (req, res) => {
  const row = await loadManageable(req);
  const count = await selectOne<{ n: number }>(
    'SELECT COUNT(*) AS n FROM listing_media WHERE listing_id = ?',
    [row.id],
  );
  if ((count?.n ?? 0) >= MAX_MEDIA_PER_LISTING) {
    throw new HttpError(400, `${MAX_MEDIA_PER_LISTING} photos et vidéos maximum par annonce.`);
  }

  await new Promise<void>((resolve, reject) =>
    mediaUpload.single('file')(req, res, (err?: unknown) => (err ? reject(err) : resolve())),
  );
  const file = req.file;
  if (!file) throw new HttpError(400, 'Aucun fichier reçu.');

  const type = mediaKind(file.mimetype);
  const path = relativePath(file.path);
  if (type === 'image' && file.size > MAX_IMAGE_BYTES) {
    await removeFile(path);
    throw new HttpError(400, 'Photo trop volumineuse (10 Mo maximum).');
  }

  const id = randomUUID();
  await exec('INSERT INTO listing_media (id, listing_id, type, path, position) VALUES (?, ?, ?, ?, ?)', [
    id,
    row.id,
    type,
    path,
    count?.n ?? 0,
  ]);
  if (currentUser(req).role !== 'admin') {
    await exec("UPDATE listings SET status = 'pending', reject_reason = NULL WHERE id = ?", [row.id]);
  }
  const [item] = await serializeMany([(await findListing(row.id)) ?? row], true);
  res.status(201).json({ item });
});

listingsRouter.delete('/listings/:id/media/:mediaId', requireAuth, async (req, res) => {
  const row = await loadManageable(req);
  const mediaId = idSchema.parse(req.params.mediaId);
  const media = await selectOne<{ path: string }>(
    'SELECT path FROM listing_media WHERE id = ? AND listing_id = ?',
    [mediaId, row.id],
  );
  if (!media) throw notFound('Fichier');
  await exec('DELETE FROM listing_media WHERE id = ?', [mediaId]);
  await removeFile(media.path);
  const [item] = await serializeMany([(await findListing(row.id)) ?? row], true);
  res.json({ item });
});

listingsRouter.post('/listings/:id/cv', requireAuth, async (req, res) => {
  const row = await loadManageable(req);
  if (row.kind !== 'professionnel') {
    throw new HttpError(400, 'Le CV est réservé aux profils professionnels.');
  }
  await new Promise<void>((resolve, reject) =>
    cvUpload.single('file')(req, res, (err?: unknown) => (err ? reject(err) : resolve())),
  );
  const file = req.file;
  if (!file) throw new HttpError(400, 'Aucun fichier reçu.');

  const status = currentUser(req).role === 'admin' ? row.status : 'pending';
  await exec('UPDATE listings SET cv_path = ?, status = ? WHERE id = ?', [
    relativePath(file.path),
    status,
    row.id,
  ]);
  await removeFile(row.cv_path);
  const [item] = await serializeMany([(await findListing(row.id)) ?? row], true);
  res.json({ item });
});
