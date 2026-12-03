import { Router } from 'express';
import rateLimit from 'express-rate-limit';

import { requireAuth } from '../auth.js';
import { select } from '../db.js';
import { keywordCondition } from '../listings.js';
import { directorySchema, type Kind } from '../validation.js';

/** Nombre maximum de contacts renvoyés en une fois (bouton « Tout enregistrer »). */
const MAX_ENTRIES = 2000;

interface EntryRow {
  id: string;
  kind: Kind;
  title: string;
  profession: string | null;
  country: string;
  city: string;
  district: string | null;
  whatsapp: string;
  full_name: string;
}

// Limite l'aspiration massive de l'annuaire.
const directoryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 150,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Trop de requêtes sur l’annuaire. Réessayez dans quelques minutes.' },
});

export const directoryRouter = Router();

/**
 * Annuaire des numéros WhatsApp des annonces publiées, réservé aux membres connectés.
 * Renvoie aussi la liste des pays et villes disponibles pour les filtres.
 */
directoryRouter.get('/directory', requireAuth, directoryLimiter, async (req, res) => {
  const { q, kind, country, city } = directorySchema.parse(req.query);

  const base = "l.status = 'approved' AND u.is_banned = 0";
  const search = keywordCondition(q, 'directory');
  const params: unknown[] = [...search.params];
  let where = `${base} AND ${search.sql}`;
  if (kind) {
    where += ' AND l.kind = ?';
    params.push(kind);
  }
  if (country) {
    where += ' AND l.country = ?';
    params.push(country);
  }
  if (city) {
    where += ' AND l.city = ?';
    params.push(city);
  }

  const [rows, countries, cities] = await Promise.all([
    select<EntryRow>(
      `SELECT l.id, l.kind, l.title, l.profession, l.country, l.city, l.district, l.whatsapp, u.full_name
       FROM listings l JOIN users u ON u.id = l.owner_id
       WHERE ${where}
       ORDER BY l.country, l.city, l.kind, u.full_name
       LIMIT ?`,
      [...params, MAX_ENTRIES + 1],
    ),
    select<{ name: string; count: number }>(
      `SELECT MIN(l.country) AS name, COUNT(*) AS count
       FROM listings l JOIN users u ON u.id = l.owner_id
       WHERE ${base} GROUP BY l.country ORDER BY name`,
    ),
    select<{ name: string; country: string; count: number }>(
      `SELECT MIN(l.city) AS name, MIN(l.country) AS country, COUNT(*) AS count
       FROM listings l JOIN users u ON u.id = l.owner_id
       WHERE ${base} GROUP BY l.country, l.city ORDER BY country, name`,
    ),
  ]);

  res.json({
    items: rows.slice(0, MAX_ENTRIES).map((r) => ({
      listingId: r.id,
      kind: r.kind,
      title: r.title,
      profession: r.profession,
      fullName: r.full_name,
      country: r.country,
      city: r.city,
      district: r.district,
      whatsapp: r.whatsapp,
    })),
    truncated: rows.length > MAX_ENTRIES,
    facets: {
      countries: countries.map((c) => ({ name: c.name, count: Number(c.count) })),
      cities: cities.map((c) => ({ name: c.name, country: c.country, count: Number(c.count) })),
    },
  });
});
