import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { config } from './config.js';
import { errorHandler, HttpError } from './errors.js';
import { accountRouter } from './routes/account.js';
import { adminRouter } from './routes/admin.js';
import { directoryRouter } from './routes/directory.js';
import { listingsRouter } from './routes/listings.js';
import { welcomeRouter } from './routes/welcome.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', 1);

  app.use(
    helmet({
      // Les photos et vidéos sont affichées par l'application web, servie depuis un autre domaine.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      // Les apps mobiles n'envoient pas d'en-tête Origin ; seul le site web est filtré.
      origin: config.corsOrigins.length > 0 ? config.corsOrigins : true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(
    '/uploads',
    express.static(config.uploadDir, {
      index: false,
      dotfiles: 'deny',
      maxAge: '7d',
      setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff'),
    }),
  );

  app.use(accountRouter);
  app.use(listingsRouter);
  app.use(directoryRouter);
  app.use(welcomeRouter);
  app.use(adminRouter);

  app.use((_req, _res, next) => next(new HttpError(404, 'Route introuvable.')));
  app.use(errorHandler);
  return app;
}
