import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';

export const PATCH = apiRoute<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const d = z.object({ is_active: z.boolean().optional(), role: z.enum(['customer', 'admin']).optional() }).parse(await readJson(req));
  if (id === a.id) throw new HttpError(409, 'Vous ne pouvez pas modifier votre propre compte ici.');
  if (d.is_active !== undefined) await db()`update users set is_active = ${d.is_active}, updated_at = now() where id = ${id}`;
  if (d.role) await db()`update users set role = ${d.role}, updated_at = now() where id = ${id}`;
  await logActivity(a.id, 'user_update', `${id} ${JSON.stringify(d)}`, clientIp(req));
  return NextResponse.json({ ok: true });
});
