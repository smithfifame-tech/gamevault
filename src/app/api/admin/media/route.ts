import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiRoute, HttpError } from '@/lib/security';
import { requireAdmin } from '@/lib/auth';

export const runtime = 'nodejs';
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];

/** Téléversement d'image (couverture, galerie, logo) → URL /api/media/:id. SVG refusé (risque XSS). */
export const POST = apiRoute(async (req) => {
  await requireAdmin();
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File) || !file.size) throw new HttpError(422, 'Choisissez une image.');
  if (!TYPES.includes(file.type)) throw new HttpError(415, 'Format accepté : JPG, PNG, WebP, AVIF ou GIF.');
  if (file.size > 3 * 1024 * 1024) throw new HttpError(413, 'Image trop lourde (3 Mo maximum).');
  const buf = Buffer.from(await file.arrayBuffer());
  const [m] = await db()<{ id: number }[]>`insert into media (filename, content_type, size, data) values (${file.name.slice(0, 140)}, ${file.type}, ${buf.length}, ${buf}) returning id`;
  return NextResponse.json({ ok: true, url: `/api/media/${m.id}` });
});
