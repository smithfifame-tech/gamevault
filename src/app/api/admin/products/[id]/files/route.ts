import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';

export const runtime = 'nodejs';
export const maxDuration = 60;
const MAX = 4 * 1024 * 1024; // limite du corps de requête des fonctions Vercel (4,5 Mo)

/** Téléversement d'un fichier distribuable. L'administrateur doit confirmer détenir les droits de distribution. */
export const POST = apiRoute<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const form = await req.formData();
  const file = form.get('file');
  if (form.get('confirmRights') !== 'yes') throw new HttpError(422, 'Confirmez que la boutique détient les droits de distribution de ce fichier.');
  if (!(file instanceof File) || file.size === 0) throw new HttpError(422, 'Choisissez un fichier.');
  if (file.size > MAX) throw new HttpError(413, 'Fichier trop volumineux (4 Mo maximum par fichier sur cet hébergement).');
  const [p] = await db()<{ product_type: string; title: string }[]>`select product_type, title from products where id = ${id}`;
  if (!p) throw new HttpError(404, 'Produit introuvable.');
  if (p.product_type !== 'download') throw new HttpError(422, 'Passez d\'abord le produit en type « Fichier téléchargeable ».');
  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name.replace(/[\\/:*?"<>|]+/g, '_').slice(0, 140) || 'fichier';
  await db()`insert into digital_files (product_id, filename, content_type, size, sha256, data)
             values (${id}, ${name}, ${file.type || 'application/octet-stream'}, ${buf.length}, ${crypto.createHash('sha256').update(buf).digest('hex')}, ${buf})`;
  await db()`update products set rights_confirmed = true, updated_at = now() where id = ${id}`;
  await logActivity(a.id, 'file_uploaded', `${p.title} ${name} (${buf.length} o) — droits confirmés`, clientIp(req));
  return NextResponse.json({ ok: true });
});
