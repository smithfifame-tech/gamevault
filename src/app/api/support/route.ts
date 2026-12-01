import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, readJson } from '@/lib/security';
import { assertNotRateLimited, getCurrentUser, recordAttempt } from '@/lib/auth';
import { emailSchema, nameSchema, textSchema } from '@/lib/validation';
import { newReference } from '@/lib/orders';
import { sendSupportEmails } from '@/lib/emails';

export const POST = apiRoute(async (req) => {
  const ip = clientIp(req);
  const d = z.object({
    name: nameSchema, email: emailSchema, orderNumber: textSchema(40).default(''),
    subject: z.string().trim().min(3, 'Précisez le sujet.').max(140), message: z.string().trim().min(10, 'Décrivez votre demande (10 caractères minimum).').max(4000),
  }).parse(await readJson(req));
  await assertNotRateLimited('support', d.email, ip);
  await recordAttempt('support', ip || d.email, ip, false);
  const user = await getCurrentUser();
  const reference = newReference('SUP');
  await db()`insert into support_tickets (reference, user_id, email, name, order_number, subject, message)
             values (${reference}, ${user?.id ?? null}, ${d.email}, ${d.name}, ${d.orderNumber.toUpperCase()}, ${d.subject}, ${d.message})`;
  after(() => sendSupportEmails({ reference, email: d.email, name: d.name, subject: d.subject, message: d.message, order_number: d.orderNumber }).catch(() => {}));
  return NextResponse.json({ ok: true, reference });
});
