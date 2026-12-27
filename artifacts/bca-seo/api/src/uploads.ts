import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import type { Request, Response } from 'express';
import multer from 'multer';

import { currentUser } from './auth.js';
import { config } from './config.js';
import { HttpError } from './errors.js';

/** Types acceptés -> extension enregistrée. L'extension vient de cette liste, jamais du nom envoyé. */
const MEDIA_TYPES: Record<string, { ext: string; kind: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', kind: 'image' },
  'image/png': { ext: '.png', kind: 'image' },
  'image/webp': { ext: '.webp', kind: 'image' },
  'video/mp4': { ext: '.mp4', kind: 'video' },
  'video/quicktime': { ext: '.mov', kind: 'video' },
  'video/webm': { ext: '.webm', kind: 'video' },
};
const DOC_TYPES: Record<string, { ext: string }> = {
  'application/pdf': { ext: '.pdf' },
};

const IMAGE_TYPES = Object.fromEntries(Object.entries(MEDIA_TYPES).filter(([, t]) => t.kind === 'image'));

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

/** Dossier des images des pages d'accueil (les autres dossiers portent l'identifiant d'un utilisateur). */
const WELCOME_FOLDER = 'accueil';

fs.mkdirSync(config.uploadDir, { recursive: true });

/** Par défaut, chaque utilisateur a son propre dossier. */
const userFolder = (req: Request) => currentUser(req).id;

function storageFor(types: Record<string, { ext: string }>, folder: (req: Request) => string = userFolder) {
  return multer.diskStorage({
    destination(req, _file, cb) {
      const dir = path.join(config.uploadDir, folder(req as Request));
      fs.mkdir(dir, { recursive: true }, (err) => cb(err, dir));
    },
    filename(_req, file, cb) {
      const ext = types[file.mimetype]?.ext ?? '';
      cb(null, `${randomUUID()}${ext}`);
    },
  });
}

function filterFor(types: Record<string, unknown>, message: string): multer.Options['fileFilter'] {
  return (_req, file, cb) => {
    if (types[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, message));
  };
}

export const mediaUpload = multer({
  storage: storageFor(MEDIA_TYPES),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 },
  fileFilter: filterFor(MEDIA_TYPES, 'Format non accepté. Photos : JPG, PNG, WebP. Vidéos : MP4, MOV, WebM.'),
});

export const cvUpload = multer({
  storage: storageFor(DOC_TYPES),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 },
  fileFilter: filterFor(DOC_TYPES, 'Le CV doit être un fichier PDF.'),
});

const imageUpload = (folder?: (req: Request) => string) =>
  multer({
    storage: storageFor(IMAGE_TYPES, folder),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
    fileFilter: filterFor(IMAGE_TYPES, 'Image non acceptée. Formats : JPG, PNG ou WebP.'),
  });

export const welcomeImageUpload = imageUpload(() => WELCOME_FOLDER);
export const profilePhotoUpload = imageUpload();

/** Reçoit une seule image (champ « file ») et renvoie son chemin relatif. */
export async function receiveImage(upload: multer.Multer, req: Request, res: Response): Promise<string> {
  try {
    await new Promise<void>((resolve, reject) =>
      upload.single('file')(req, res, (err?: unknown) => (err ? reject(err) : resolve())),
    );
  } catch (err) {
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      throw new HttpError(400, 'Image trop volumineuse (10 Mo maximum).');
    }
    throw err;
  }
  if (!req.file) throw new HttpError(400, 'Aucune image reçue.');
  return relativePath(req.file.path);
}

export function mediaKind(mimetype: string): 'image' | 'video' {
  const kind = MEDIA_TYPES[mimetype]?.kind;
  if (!kind) throw new HttpError(400, 'Format non accepté.');
  return kind;
}

/** Chemin relatif stocké en base : "<userId>/<fichier>". */
export function relativePath(absolute: string): string {
  return path.relative(config.uploadDir, absolute).split(path.sep).join('/');
}

export function publicUrl(relative: string | null): string | null {
  return relative ? `${config.publicUrl}/uploads/${relative}` : null;
}

/** Supprime un fichier envoyé, sans échouer s'il n'existe plus. */
export async function removeFile(relative: string | null | undefined): Promise<void> {
  if (!relative) return;
  const absolute = path.resolve(config.uploadDir, relative);
  if (!absolute.startsWith(config.uploadDir + path.sep)) return;
  await fs.promises.rm(absolute, { force: true });
}

export async function removeUserFolder(userId: string): Promise<void> {
  const dir = path.resolve(config.uploadDir, userId);
  if (!dir.startsWith(config.uploadDir + path.sep)) return;
  await fs.promises.rm(dir, { recursive: true, force: true });
}
