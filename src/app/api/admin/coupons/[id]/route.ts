import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';

type Ctx = { params: Promise<{ id: string }> };
export const PATCH = apiRoute<Ctx>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const d = z.object({ is_active: z.boolean() }).parse(await readJson(req));
  await db()`update coupons set is_active = ${d.is_active} where id = ${id}`;
  await logActivity(a.id, 'coupon_toggle', String(id), clientIp(req));
  return NextResponse.json({ ok: true });
});
export const DELETE = apiRoute<Ctx>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  await db()`delete from coupons where id = ${id}`;
  await logActivity(a.id, 'coupon_delete', String(id), clientIp(req));
  return NextResponse.json({ ok: true });
});
