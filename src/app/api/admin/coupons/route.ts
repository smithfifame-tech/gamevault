import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';
import { couponSchema } from './schema';

export const POST = apiRoute(async (req) => {
  const a = await requireAdmin();
  const c = couponSchema.parse(await readJson(req));
  const r = await db()`insert into coupons ${db()(c)} on conflict (code) do nothing returning id`;
  if (!r.length) throw new HttpError(409, 'Ce code existe déjà.');
  await logActivity(a.id, 'coupon_create', c.code, clientIp(req));
  return NextResponse.json({ ok: true });
});
