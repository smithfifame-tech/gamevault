import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, readJson } from '@/lib/security';
import { requireAdmin } from '@/lib/auth';

export const PATCH = apiRoute<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  await requireAdmin();
  const id = Number((await ctx.params).id);
  const d = z.object({ status: z.enum(['open', 'answered', 'closed']), admin_note: z.string().max(2000).default('') }).parse(await readJson(req));
  await db()`update support_tickets set status = ${d.status}, admin_note = ${d.admin_note}, updated_at = now() where id = ${id}`;
  return NextResponse.json({ ok: true });
});
