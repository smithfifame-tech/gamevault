import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson, sha256 } from '@/lib/security';
import { hashPassword, passwordPolicy, logActivity } from '@/lib/auth';

export const POST = apiRoute(async (req) => {
  const d = z.object({ token: z.string().min(20).max(200), password: z.string().min(1).max(200) }).parse(await readJson(req));
  const pol = passwordPolicy(d.password);
  if (pol) throw new HttpError(422, pol);
  const userId = await db().begin(async (sql) => {
    const [r] = await sql<{ id: number; user_id: number }[]>`
      select id, user_id from password_resets where token_hash = ${sha256(d.token)} and used_at is null and expires_at > now() for update`;
    if (!r) throw new HttpError(400, 'Ce lien est invalide ou a expiré. Faites une nouvelle demande.');
    await sql`update password_resets set used_at = now() where id = ${r.id}`;
    await sql`update users set password_hash = ${await hashPassword(d.password)}, must_change_password = false, updated_at = now() where id = ${r.user_id}`;
    return Number(r.user_id);
  });
  await logActivity(userId, 'password_reset', '', clientIp(req));
  return NextResponse.json({ ok: true });
});
