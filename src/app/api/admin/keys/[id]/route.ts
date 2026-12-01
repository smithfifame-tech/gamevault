import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';

/** Retire une clé du stock (seules les clés non livrées peuvent être révoquées). */
export const DELETE = apiRoute<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const r = await db()`update license_keys set status = 'revoked' where id = ${id} and status = 'available' returning id`;
  if (!r.length) throw new HttpError(409, 'Clé introuvable ou déjà livrée.');
  await logActivity(a.id, 'key_revoked', String(id), clientIp(req));
  return NextResponse.json({ ok: true });
});
