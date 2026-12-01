import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email('Adresse e-mail invalide.').max(160);
export const nameSchema = z.string().trim().min(1, 'Ce champ est obligatoire.').max(80)
  .refine((s) => !/[<>{}]/.test(s), 'Caractères non autorisés.');
export const phoneSchema = z.string().trim().max(24)
  .refine((s) => s === '' || /^\+?[0-9 ().-]{8,22}$/.test(s), 'Numéro de téléphone invalide.');
export const textSchema = (max: number) => z.string().trim().max(max);
