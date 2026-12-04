import fs from 'node:fs';
import path from 'node:path';

import express from 'express';
import helmet from 'helmet';

import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';

/** Same API/auth/MariaDB, served with the precompiled web app on one domain. */
export function createPleskApp() {
  const app = express();
  const publicDir = path.resolve('public');
  if (!fs.existsSync(path.join(publicDir, 'index.html'))) {
    throw new Error('public/index.html absent : préparer la version avec pnpm build:plesk.');
  }
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);
  // Expo's exported HTML contains inline bootstrap/style tags.
  // API responses retain the original API Helmet configuration.
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use('/api', createApp());
  // Preserve media URLs produced by the original PUBLIC_URL configuration.
  app.use('/uploads', express.static(config.uploadDir, {
    index: false,
    dotfiles: 'deny',
    maxAge: '7d',
    setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
  }));
  app.use('/uploads', (_req, res) => res.status(404).json({ error: 'Fichier introuvable.' }));

  // Only this directory is public. Never expose the repository, .env or SQL.
  app.use(express.static(publicDir, {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res, filename) => {
      res.setHeader('Cache-Control', filename.includes(`${path.sep}_expo${path.sep}`)
        ? 'public, max-age=31536000, immutable'
        : 'no-cache');
    },
  }));
  // Explicit SPA routes: unknown assets and private files must be real 404s.
  const pages = /^\/(?:welcome|login|register|account|admin|contacts|mine|listing\/(?:edit|[a-zA-Z0-9-]+))?\/?$/;
  app.get(pages, (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(publicDir, 'index.html'));
  });
  app.use((_req, res) => res.status(404).json({ error: 'Route introuvable.' }));
  return app;
}

export function start() {
  const server = createPleskApp().listen(config.port, () => {
    console.info('BCA SEO : site précompilé et API démarrés.');
  });
  let stopping = false;
  function shutdown() {
    if (stopping) return;
    stopping = true;
    const deadline = setTimeout(() => process.exit(1), 10_000);
    deadline.unref();
    server.close(() => {
      void pool.end().finally(() => {
        clearTimeout(deadline);
        process.exit(0);
      });
    });
  }
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  server.on('error', (err: NodeJS.ErrnoException) => {
    console.error(`Démarrage impossible (${err.code ?? 'erreur serveur'}).`);
    process.exit(1);
  });
  return server;
}
