import { Router } from 'express';

import { currentUser, requireAdmin, requireAuth } from '../auth.js';
import { exec, select, selectOne } from '../db.js';
import { HttpError, notFound } from '../errors.js';
import { findListing, keywordCondition, LISTING_COLUMNS, LISTING_FROM, serializeMany, type ListingRow } from '../listings.js';
import { removeUserFolder } from '../uploads.js';
import { adminListQuerySchema, adminStatusSchema, adminUserPatchSchema, idSchema } from '../validation.js';
import { serializeUser } from './account.js';

const PAGE_SIZE = 30;

export const adminRouter = Router();
adminRouter.use('/admin', requireAuth, requireAdmin);

adminRouter.get('/admin/stats', async (_req, res) => {
  const row = await selectOne<Record<string, number>>(`
    SELECT
      (SELECT COUNT(*) FROM users) AS users,
      (SELECT COUNT(*) FROM users WHERE is_banned = 1) AS banned,
      (SELECT COUNT(*) FROM listings WHERE status = 'pending') AS pending,
      (SELECT COUNT(*) FROM listings WHERE status = 'approved') AS approved,
      (SELECT COUNT(*) FROM listings WHERE status = 'rejected') AS rejected`);
  res.json({ stats: row });
});

// --- Utilisateurs --------------------------------------------------------------

adminRouter.get('/admin/users', async (req, res) => {
  const { q, page } = adminListQuerySchema.parse(req.query);
  const like = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  const rows = await select<Parameters<typeof serializeUser>[0] & { listings: number }>(
    `SELECT u.*, (SELECT COUNT(*) FROM listings l WHERE l.owner_id = u.id) AS listings
     FROM users u
     WHERE (? = '' OR u.full_name LIKE ? OR u.email LIKE ? OR u.city LIKE ? OR u.whatsapp LIKE ?)
     ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    [q, like, like, like, like, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  res.json({
    items: rows.slice(0, PAGE_SIZE).map((r) => ({ ...serializeUser(r), listings: Number(r.listings) })),
    hasMore: rows.length > PAGE_SIZE,
    page,
  });
});

adminRouter.patch('/admin/users/:id', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const input = adminUserPatchSchema.parse(req.body);
  if (id === currentUser(req).id) {
    throw new HttpError(400, 'Vous ne pouvez pas modifier votre propre rôle ou statut.');
  }
  const target = await selectOne<{ id: string }>('SELECT id FROM users WHERE id = ?', [id]);
  if (!target) throw notFound('Utilisateur');

  if (input.role !== undefined) await exec('UPDATE users SET role = ? WHERE id = ?', [input.role, id]);
  if (input.isBanned !== undefined) {
    await exec('UPDATE users SET is_banned = ? WHERE id = ?', [input.isBanned ? 1 : 0, id]);
  }
  const user = await selectOne<Parameters<typeof serializeUser>[0]>('SELECT * FROM users WHERE id = ?', [id]);
  res.json({ user: user && serializeUser(user) });
});

adminRouter.delete('/admin/users/:id', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  if (id === currentUser(req).id) throw new HttpError(400, 'Vous ne pouvez pas supprimer votre propre compte.');
  const result = await exec('DELETE FROM users WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw notFound('Utilisateur');
  // Les annonces et médias sont supprimés en cascade ; on efface aussi les fichiers.
  await removeUserFolder(id);
  res.status(204).end();
});

// --- Annonces ------------------------------------------------------------------

adminRouter.get('/admin/listings', async (req, res) => {
  const { q, status, page } = adminListQuerySchema.parse(req.query);
  const search = keywordCondition(q, 'admin');
  const params: unknown[] = [...search.params];
  let where = search.sql;
  if (status) {
    where += ' AND l.status = ?';
    params.push(status);
  }
  const rows = await select<ListingRow>(
    `SELECT ${LISTING_COLUMNS} ${LISTING_FROM} WHERE ${where}
     ORDER BY (l.status = 'pending') DESC, l.updated_at DESC LIMIT ? OFFSET ?`,
    [...params, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE],
  );
  res.json({
    items: await serializeMany(rows.slice(0, PAGE_SIZE), true),
    hasMore: rows.length > PAGE_SIZE,
    page,
  });
});

adminRouter.patch('/admin/listings/:id/status', async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const input = adminStatusSchema.parse(req.body);
  const result = await exec('UPDATE listings SET status = ?, reject_reason = ? WHERE id = ?', [
    input.status,
    input.status === 'rejected' ? input.reason : null,
    id,
  ]);
  if (result.affectedRows === 0) throw notFound('Annonce');
  const row = await findListing(id);
  if (!row) throw notFound('Annonce');
  const [item] = await serializeMany([row], true);
  res.json({ item });
});
