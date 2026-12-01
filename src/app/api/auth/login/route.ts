import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { assertNotRateLimited, checkPassword, recordAttempt, startSession, logActivity } from '@/lib/auth';
import { emailSchema } from '@/lib/validation';

const schema = z.object({ email: emailSchema, password: z.string().min(1).max(200) });
// Hash factice : temps de réponse identique que le compte existe ou non
const DUMMY = '$2b$12$V9NJbnCdRyFzoSi2/NnA0.E1eiGQuWd6X00OB2cS.Icl6TC3hyda6';

export const POST = apiRoute(async (req) => {
  const ip = clientIp(req);
  const d = schema.parse(await readJson(req));
  await assertNotRateLimited('login', d.email, ip);
  const [u] = await db()<{ id: number; password_hash: string; role: string; must_change_password: boolean; is_active: boolean }[]>`
    select id, password_hash, role, must_change_password, is_active from users where email = ${d.email}`;
  const ok = await checkPassword(d.password, u?.password_hash ?? DUMMY);
  if (!u || !ok || !u.is_active) {
    await recordAttempt('login', d.email, ip, false);
    throw new HttpError(401, u && ok && !u.is_active ? 'Ce compte est désactivé. Contactez le support.' : 'E-mail ou mot de passe incorrect.');
  }
  await recordAttempt('login', d.email, ip, true);
  await startSession({ id: Number(u.id), role: u.role, must_change_password: u.must_change_password });
  await logActivity(Number(u.id), u.role === 'admin' ? 'admin_login' : 'login', '', ip);
  return NextResponse.json({ ok: true, role: u.role, mustChangePassword: u.must_change_password });
});
