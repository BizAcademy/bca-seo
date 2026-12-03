import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Élément') => new HttpError(404, `${what} introuvable.`);
export const forbidden = () => new HttpError(403, 'Action non autorisée.');

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    res.status(400).json({
      error: issue?.message ?? 'Données invalides.',
      field: issue?.path.join('.') || undefined,
    });
    return;
  }
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Fichier trop volumineux (50 Mo maximum).'
        : 'Envoi du fichier impossible.';
    res.status(400).json({ error: message });
    return;
  }
  if (err && typeof err === 'object' && 'type' in err && err.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Requête mal formée.' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Erreur interne du serveur. Réessayez plus tard.' });
};
