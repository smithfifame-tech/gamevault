import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, readJson } from '@/lib/security';
import { requireUser } from '@/lib/auth';
import { nameSchema } from '@/lib/validation';

export const PATCH = apiRoute(async (req) => {
  const u = await requireUser();
  const d = z.object({ firstName: nameSchema, lastName: nameSchema }).parse(await readJson(req));
  await db()`update users set first_name = ${d.firstName}, last_name = ${d.lastName}, updated_at = now() where id = ${u.id}`;
  return NextResponse.json({ ok: true });
});
