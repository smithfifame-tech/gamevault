import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { assertNotRateLimited, hashPassword, passwordPolicy, recordAttempt, startSession, logActivity } from '@/lib/auth';
import { emailSchema, nameSchema } from '@/lib/validation';
import { sendAccountCreatedEmail } from '@/lib/emails';

const schema = z.object({
  email: emailSchema, password: z.string().min(1).max(200), firstName: nameSchema, lastName: nameSchema,
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Veuillez accepter les conditions générales.' }) }),
});

export const POST = apiRoute(async (req) => {
  const ip = clientIp(req);
  const d = schema.parse(await readJson(req));
  await assertNotRateLimited('register', d.email, ip);
  const pol = passwordPolicy(d.password);
  if (pol) throw new HttpError(422, pol);
  const exists = await db()`select 1 from users where email = ${d.email}`;
  if (exists.length) {
    await recordAttempt('register', d.email, ip, false);
    throw new HttpError(409, 'Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez votre mot de passe.');
  }
  const [u] = await db()<{ id: number }[]>`
    insert into users (email, password_hash, first_name, last_name) values (${d.email}, ${await hashPassword(d.password)}, ${d.firstName}, ${d.lastName})
    returning id`;
  await startSession({ id: Number(u.id), role: 'customer', must_change_password: false });
  await logActivity(Number(u.id), 'register', '', ip);
  after(() => sendAccountCreatedEmail({ email: d.email, first_name: d.firstName }).catch(() => {}));
  return NextResponse.json({ ok: true });
});
