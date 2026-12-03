import { z } from 'zod';

export const KINDS = [
  'professionnel',
  'logement',
  'hotel',
  'restaurant',
  'piscine',
  'ecole',
  'autre',
] as const;
export type Kind = (typeof KINDS)[number];

export const STATUSES = ['pending', 'approved', 'rejected'] as const;
export type Status = (typeof STATUSES)[number];

/** Transforme "" en null, pour les champs facultatifs. */
const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} : ${max} caractères maximum.`)
    .nullish()
    .transform((v) => (v ? v : null));

export const whatsappSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .pipe(
    z
      .string()
      .regex(/^\+[1-9]\d{6,14}$/, 'Numéro WhatsApp au format international, ex. +237 690 00 00 00.'),
  );

const place = (label: string) =>
  z
    .string({ error: `${label} obligatoire.` })
    .trim()
    .min(2, `${label} : 2 caractères minimum.`)
    .max(60, `${label} : 60 caractères maximum.`);

export const registerSchema = z.object({
  fullName: z
    .string({ error: 'Nom obligatoire.' })
    .trim()
    .min(2, 'Nom : 2 caractères minimum.')
    .max(80, 'Nom : 80 caractères maximum.'),
  email: z
    .string({ error: 'E-mail obligatoire.' })
    .trim()
    .toLowerCase()
    .max(190)
    .pipe(z.email('Adresse e-mail invalide.')),
  password: z
    .string({ error: 'Mot de passe obligatoire.' })
    .min(8, 'Mot de passe : 8 caractères minimum.')
    .max(200, 'Mot de passe trop long.'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(190),
  password: z.string().max(200),
});

export const profileSchema = z.object({
  fullName: registerSchema.shape.fullName,
  whatsapp: whatsappSchema.nullish().transform((v) => v ?? null),
  country: optionalText(60, 'Pays'),
  city: optionalText(60, 'Ville'),
});

export const listingSchema = z
  .object({
    kind: z.enum(KINDS, { error: 'Catégorie invalide.' }),
    title: z
      .string({ error: 'Titre obligatoire.' })
      .trim()
      .min(3, 'Titre : 3 caractères minimum.')
      .max(100, 'Titre : 100 caractères maximum.'),
    description: z
      .string()
      .trim()
      .max(3000, 'Description : 3000 caractères maximum.')
      .nullish()
      .transform((v) => v ?? ''),
    profession: optionalText(80, 'Métier'),
    experienceYears: z
      .number({ error: "Années d'expérience : nombre attendu." })
      .int("Années d'expérience : nombre entier attendu.")
      .min(0, "Années d'expérience : 0 minimum.")
      .max(70, "Années d'expérience : 70 maximum.")
      .nullish()
      .transform((v) => v ?? null),
    educationLevel: optionalText(80, "Niveau d'études"),
    portfolioUrl: z
      .string()
      .trim()
      .max(300, 'Lien du portfolio trop long.')
      .nullish()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || /^https?:\/\/[^\s]+\.[^\s]+$/i.test(v), {
        message: 'Lien du portfolio invalide (il doit commencer par https://).',
      }),
    country: place('Pays'),
    city: place('Ville'),
    district: optionalText(80, 'Quartier'),
    whatsapp: whatsappSchema,
    price: z
      .number({ error: 'Prix : nombre attendu.' })
      .min(0, 'Le prix ne peut pas être négatif.')
      .max(1_000_000_000_000, 'Prix trop élevé.')
      .nullish()
      .transform((v) => v ?? null),
    priceUnit: optionalText(30, 'Unité du prix'),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'professionnel' && !v.profession) {
      ctx.addIssue({ code: 'custom', path: ['profession'], message: 'Indiquez votre métier.' });
    }
  });
export type ListingInput = z.infer<typeof listingSchema>;

export const searchSchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  kind: z.enum(KINDS).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
});

export const directorySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  kind: z.enum(KINDS).optional(),
  country: z.string().trim().max(60).optional(),
  city: z.string().trim().max(60).optional(),
});

export const idSchema = z.uuid('Identifiant invalide.');

export const adminUserPatchSchema = z
  .object({
    role: z.enum(['user', 'admin']).optional(),
    isBanned: z.boolean().optional(),
  })
  .refine((v) => v.role !== undefined || v.isBanned !== undefined, {
    message: 'Aucune modification demandée.',
  });

export const adminStatusSchema = z
  .object({
    status: z.enum(STATUSES),
    reason: optionalText(300, 'Motif'),
  })
  .superRefine((v, ctx) => {
    if (v.status === 'rejected' && !v.reason) {
      ctx.addIssue({ code: 'custom', path: ['reason'], message: 'Indiquez le motif du refus.' });
    }
  });

export const adminListQuerySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  status: z.enum(STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
});
