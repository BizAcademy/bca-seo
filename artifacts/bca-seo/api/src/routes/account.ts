import { randomUUID } from 'node:crypto';

import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { currentUser, requireAuth, signToken, type Role } from '../auth.js';
import { exec, selectOne } from '../db.js';
import { HttpError } from '../errors.js';
import { profilePhotoUpload, publicUrl, receiveImage, removeFile } from '../uploads.js';
import { loginSchema, profileSchema, registerSchema } from '../validation.js';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  whatsapp: string | null;
  country: string | null;
  city: string | null;
  /** Absent tant que la colonne n'a pas été ajoutée en base (voir db/schema.sql). */
  photo_path?: string | null;
  role: Role;
  is_banned: number;
  created_at: Date;
}

export function serializeUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    whatsapp: u.whatsapp,
    country: u.country,
    city: u.city,
    photoUrl: publicUrl(u.photo_path ?? null),
    role: u.role,
    isBanned: Boolean(u.is_banned),
    createdAt: u.created_at,
  };
}

const findById = (id: string) => selectOne<UserRow>('SELECT * FROM users WHERE id = ?', [id]);

// Limite les tentatives de connexion / inscription (anti force brute).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessayez dans 15 minutes.' },
});

// Empreinte factice : la vérification prend le même temps que l'e-mail existe ou non.
const DUMMY_HASH = bcrypt.hashSync('bca-seo-dummy-password', 12);

export const accountRouter = Router();

accountRouter.post('/auth/register', authLimiter, async (req, res) => {
  const input = registerSchema.parse(req.body);
  const existing = await selectOne('SELECT id FROM users WHERE email = ?', [input.email]);
  if (existing) throw new HttpError(409, 'Un compte existe déjà avec cet e-mail.');

  const id = randomUUID();
  const hash = await bcrypt.hash(input.password, 12);
  await exec('INSERT INTO users (id, email, password_hash, full_name) VALUES (?, ?, ?, ?)', [
    id,
    input.email,
    hash,
    input.fullName,
  ]);
  const user = await findById(id);
  if (!user) throw new HttpError(500, 'Création du compte impossible.');
  res.status(201).json({ token: signToken(id), user: serializeUser(user) });
});

accountRouter.post('/auth/login', authLimiter, async (req, res) => {
  const input = loginSchema.parse(req.body);
  const user = await selectOne<UserRow>('SELECT * FROM users WHERE email = ?', [input.email]);
  const ok = await bcrypt.compare(input.password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'E-mail ou mot de passe incorrect.');
  if (user.is_banned) throw new HttpError(403, 'Ce compte a été suspendu.');
  res.json({ token: signToken(user.id), user: serializeUser(user) });
});

accountRouter.get('/me', requireAuth, async (req, res) => {
  const user = await findById(currentUser(req).id);
  if (!user) throw new HttpError(401, 'Connectez-vous pour continuer.');
  res.json({ user: serializeUser(user) });
});

accountRouter.patch('/me', requireAuth, async (req, res) => {
  const input = profileSchema.parse(req.body);
  const { id } = currentUser(req);
  await exec('UPDATE users SET full_name = ?, whatsapp = ?, country = ?, city = ? WHERE id = ?', [
    input.fullName,
    input.whatsapp,
    input.country,
    input.city,
    id,
  ]);
  const user = await findById(id);
  if (!user) throw new HttpError(401, 'Connectez-vous pour continuer.');
  res.json({ user: serializeUser(user) });
});

/** Enregistre la nouvelle photo de profil (ou null), puis efface l'ancien fichier. */
async function replacePhoto(id: string, path: string | null) {
  const previous = await findById(id);
  try {
    await exec('UPDATE users SET photo_path = ? WHERE id = ?', [path, id]);
  } catch (err) {
    await removeFile(path);
    throw err;
  }
  await removeFile(previous?.photo_path);
  const user = await findById(id);
  if (!user) throw new HttpError(401, 'Connectez-vous pour continuer.');
  return serializeUser(user);
}

accountRouter.put('/me/photo', requireAuth, async (req, res) => {
  const path = await receiveImage(profilePhotoUpload, req, res);
  res.json({ user: await replacePhoto(currentUser(req).id, path) });
});

accountRouter.delete('/me/photo', requireAuth, async (req, res) => {
  res.json({ user: await replacePhoto(currentUser(req).id, null) });
});
