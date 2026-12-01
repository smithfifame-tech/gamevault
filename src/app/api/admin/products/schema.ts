import { z } from 'zod';

const url = z.string().trim().max(600).refine((s) => s === '' || /^https:\/\//.test(s) || /^\/api\/media\/\d+$/.test(s), 'URL d\'image invalide (https:// ou image téléversée).');
const dateOrNull = z.string().trim().max(40).transform((s) => (s ? s : null)).nullable().default(null);

export const productSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/, 'Identifiant URL : lettres minuscules, chiffres et tirets.'),
  title: z.string().trim().min(2, 'Nom du jeu requis.').max(140),
  tagline: z.string().trim().max(200).default(''),
  description: z.string().trim().max(8000).default(''),
  publisher: z.string().trim().max(120).default(''),
  developer: z.string().trim().max(120).default(''),
  release_date: dateOrNull,
  release_status: z.string().trim().max(200).default(''),
  product_type: z.enum(['key', 'download']),
  platforms: z.array(z.string().max(40)).min(1, 'Choisissez au moins une plateforme.').max(10),
  categories: z.array(z.string().max(40)).max(10).default([]),
  region: z.string().trim().max(120).default(''),
  languages: z.string().trim().max(300).default(''),
  compatibility: z.string().trim().max(1000).default(''),
  delivery_info: z.string().trim().max(1000).default(''),
  refund_info: z.string().trim().max(1000).default(''),
  price: z.coerce.number().min(0).max(100_000_000),
  sale_price: z.union([z.coerce.number().min(0).max(100_000_000), z.null()]).default(null),
  sale_ends_at: dateOrNull,
  max_per_order: z.coerce.number().int().min(1).max(50).default(5),
  cover_url: url.default(''),
  hero_url: url.default(''),
  images: z.array(url).max(12).default([]),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  is_demo: z.boolean().default(false),
  rights_confirmed: z.boolean().default(false),
  sort: z.coerce.number().int().min(0).max(10000).default(100),
}).refine((p) => p.sale_price === null || p.sale_price < p.price, { message: 'Le prix promotionnel doit être inférieur au prix normal.', path: ['sale_price'] });
export type ProductInput = z.infer<typeof productSchema>;
