import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { checkPassword, getCurrentUser, hashPassword, passwordPolicy, startSession, logActivity } from '@/lib/auth';

export const POST = apiRoute(async (req) => {
  const u = await getCurrentUser();
  if (!u) throw new HttpError(401, 'Veuillez vous connecter.');
  const d = z.object({ current: z.string().min(1).max(200), next: z.string().min(1).max(200) }).parse(await readJson(req));
  const [row] = await db()<{ password_hash: string }[]>`select password_hash from users where id = ${u.id}`;
  if (!(await checkPassword(d.current, row.password_hash))) throw new HttpError(401, 'Mot de passe actuel incorrect.');
  const pol = passwordPolicy(d.next);
  if (pol) throw new HttpError(422, pol);
  if (d.next === d.current) throw new HttpError(422, 'Le nouveau mot de passe doit être différent.');
  await db()`update users set password_hash = ${await hashPassword(d.next)}, must_change_password = false, updated_at = now() where id = ${u.id}`;
  await startSession({ id: u.id, role: u.role, must_change_password: false });
  await logActivity(u.id, 'password_changed', '', clientIp(req));
  return NextResponse.json({ ok: true });
});
