import type { NextFunction, Request, RequestHandler, Response } from 'express';
import jwt from 'jsonwebtoken';

import { config } from './config.js';
import { selectOne } from './db.js';
import { HttpError } from './errors.js';

export type Role = 'user' | 'admin';

export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256',
  });
}

function readUserId(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), config.jwtSecret, { algorithms: ['HS256'] });
    return typeof payload === 'object' && typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

async function loadUser(req: Request): Promise<AuthUser | null> {
  const id = readUserId(req);
  if (!id) return null;
  // Relu en base à chaque requête : un bannissement ou un changement de rôle s'applique tout de suite.
  const row = await selectOne<{ id: string; role: Role; is_banned: number }>(
    'SELECT id, role, is_banned FROM users WHERE id = ?',
    [id],
  );
  if (!row || row.is_banned) return null;
  return { id: row.id, role: row.role };
}

/** Exige un utilisateur connecté (et non banni). */
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const user = await loadUser(req);
  if (!user) throw new HttpError(401, 'Connectez-vous pour continuer.');
  req.user = user;
  next();
};

/** Exige un administrateur. À placer après requireAuth. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') throw new HttpError(403, 'Accès réservé aux administrateurs.');
  next();
}

/** Renvoie l'utilisateur connecté (à utiliser après requireAuth). */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new HttpError(401, 'Connectez-vous pour continuer.');
  return req.user;
}
