import { z } from 'zod';
const d = z.string().trim().max(40).transform((s) => (s ? s : null)).nullable().default(null);
export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(30).regex(/^[A-Z0-9_-]+$/, 'Code : lettres, chiffres, tirets.'),
  kind: z.enum(['percent', 'amount']), value: z.coerce.number().positive().max(100_000_000),
  min_total: z.coerce.number().min(0).default(0), max_uses: z.union([z.coerce.number().int().positive(), z.null()]).default(null),
  starts_at: d, ends_at: d, is_active: z.boolean().default(true),
}).refine((c) => c.kind !== 'percent' || c.value <= 100, { message: 'Un pourcentage ne peut pas dépasser 100.', path: ['value'] });
