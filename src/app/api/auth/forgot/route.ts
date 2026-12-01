import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, randomToken, readJson, sha256 } from '@/lib/security';
import { assertNotRateLimited, recordAttempt } from '@/lib/auth';
import { emailSchema } from '@/lib/validation';
import { sendPasswordResetEmail } from '@/lib/emails';
import { siteUrl } from '@/lib/settings';

export const POST = apiRoute(async (req) => {
  const ip = clientIp(req);
  const { email } = z.object({ email: emailSchema }).parse(await readJson(req));
  await assertNotRateLimited('reset', email, ip);
  await recordAttempt('reset', email, ip, false); // compte chaque demande (anti-abus)
  const [u] = await db()<{ id: number }[]>`select id from users where email = ${email} and is_active`;
  if (u) {
    const token = randomToken(32);
    await db()`update password_resets set used_at = now() where user_id = ${u.id} and used_at is null`;
    await db()`insert into password_resets (user_id, token_hash, expires_at) values (${u.id}, ${sha256(token)}, now() + interval '1 hour')`;
    await sendPasswordResetEmail(email, `${siteUrl()}/reinitialiser?token=${encodeURIComponent(token)}`);
  }
  // Réponse identique que le compte existe ou non (pas d'énumération des comptes)
  return NextResponse.json({ ok: true });
});
