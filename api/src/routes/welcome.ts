import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';

import { requireAdmin, requireAuth } from '../auth.js';
import { exec, select, selectOne } from '../db.js';
import { HttpError } from '../errors.js';
import { publicUrl, relativePath, removeFile, welcomeImageUpload } from '../uploads.js';

/** Pages d'accueil dont l'image peut être changée (même ordre que dans l'application). */
export const WELCOME_SLIDES = ['bienvenue', 'professionnels', 'lieux', 'whatsapp', 'connexion'] as const;
type Slide = (typeof WELCOME_SLIDES)[number];

const slideSchema = z.enum(WELCOME_SLIDES, { error: "Page d'accueil inconnue." });

/** URL de l'image de chaque page, ou null pour garder l'illustration intégrée. */
async function welcomeImages(): Promise<Record<Slide, string | null>> {
  const images = Object.fromEntries(WELCOME_SLIDES.map((s) => [s, null])) as Record<Slide, string | null>;
  const rows = await select<{ slide: string; path: string }>('SELECT slide, path FROM welcome_images');
  for (const row of rows) {
    const slide = slideSchema.safeParse(row.slide);
    if (slide.success) images[slide.data] = publicUrl(row.path);
  }
  return images;
}

export const welcomeRouter = Router();

// Public : les pages d'accueil sont vues avant toute connexion.
welcomeRouter.get('/welcome', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.json({ images: await welcomeImages() });
});

welcomeRouter.put('/admin/welcome/:slide/image', requireAuth, requireAdmin, async (req, res) => {
  const slide = slideSchema.parse(req.params.slide);
  try {
    await new Promise<void>((resolve, reject) =>
      welcomeImageUpload.single('file')(req, res, (err?: unknown) => (err ? reject(err) : resolve())),
    );
  } catch (err) {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      throw new HttpError(400, 'Image trop volumineuse (10 Mo maximum).');
    }
    throw err;
  }
  const file = req.file;
  if (!file) throw new HttpError(400, 'Aucune image reçue.');

  const previous = await selectOne<{ path: string }>('SELECT path FROM welcome_images WHERE slide = ?', [slide]);
  await exec(
    'INSERT INTO welcome_images (slide, path) VALUES (?, ?) ON DUPLICATE KEY UPDATE path = VALUES(path)',
    [slide, relativePath(file.path)],
  );
  await removeFile(previous?.path);
  res.json({ images: await welcomeImages() });
});

// Retire l'image : la page reprend son illustration intégrée.
welcomeRouter.delete('/admin/welcome/:slide/image', requireAuth, requireAdmin, async (req, res) => {
  const slide = slideSchema.parse(req.params.slide);
  const previous = await selectOne<{ path: string }>('SELECT path FROM welcome_images WHERE slide = ?', [slide]);
  await exec('DELETE FROM welcome_images WHERE slide = ?', [slide]);
  await removeFile(previous?.path);
  res.json({ images: await welcomeImages() });
});
