import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, readJson } from '@/lib/security';
import { requireAdmin } from '@/lib/auth';

export const PATCH = apiRoute<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  await requireAdmin();
  const id = Number((await ctx.params).id);
  const d = z.object({ status: z.enum(['approved', 'rejected', 'pending']) }).parse(await readJson(req));
  await db()`update reviews set status = ${d.status} where id = ${id}`;
  return NextResponse.json({ ok: true });
});
