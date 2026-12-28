import path from 'node:path';
import { environmentDiagnostic } from './environment-diagnostic.js';

// Server-managed environment only. Never load secrets from a file or generate
// a fallback signing key: a missing setting must fail explicitly.
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Variable d'environnement serveur absente ou vide : ${name}. ` +
      `La définir dans l'environnement Node.js de Plesk puis redémarrer l'application.\n` +
      environmentDiagnostic(),
    );
  }
  return value;
}

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = required('JWT_SECRET');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET doit contenir au moins 32 caractères.');
}

export const config = {
  port,
  db: {
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD ?? '',
    database: required('DB_NAME'),
  },
  jwtSecret,
  jwtExpiresIn: '30d',
  uploadDir: path.resolve(process.env.UPLOAD_DIR ?? 'uploads'),
  publicUrl: (process.env.PUBLIC_URL ?? `http://localhost:${port}`).replace(/\/+$/, ''),
  corsOrigins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  trustProxy: process.env.TRUST_PROXY === '1',
  // Facultatif. Visible dans le navigateur : à restreindre au domaine du site chez Google.
  mapsEmbedKey: (process.env.GOOGLE_MAPS_EMBED_KEY ?? '').trim(),
} as const;
