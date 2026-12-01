import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = apiRoute<Ctx>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const d = z.object({ is_active: z.boolean() }).parse(await readJson(req));
  const r = await db()`update digital_files set is_active = ${d.is_active} where id = ${id} returning id`;
  if (!r.length) throw new HttpError(404, 'Fichier introuvable.');
  await logActivity(a.id, d.is_active ? 'file_enabled' : 'file_disabled', String(id), clientIp(req));
  return NextResponse.json({ ok: true });
});

export const DELETE = apiRoute<Ctx>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const r = await db()`delete from digital_files where id = ${id} returning id`;
  if (!r.length) throw new HttpError(404, 'Fichier introuvable.');
  await logActivity(a.id, 'file_deleted', String(id), clientIp(req));
  return NextResponse.json({ ok: true });
});
