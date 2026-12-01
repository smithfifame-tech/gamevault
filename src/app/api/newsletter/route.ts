import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, randomToken, readJson } from '@/lib/security';
import { assertNotRateLimited, recordAttempt } from '@/lib/auth';
import { emailSchema } from '@/lib/validation';

export const POST = apiRoute(async (req) => {
  const ip = clientIp(req);
  const { email } = z.object({ email: emailSchema }).parse(await readJson(req));
  await assertNotRateLimited('newsletter', email, ip);
  await recordAttempt('newsletter', ip || email, ip, false);
  await db()`insert into newsletter_subscribers (email, unsubscribe_token) values (${email}, ${randomToken(18)}) on conflict (email) do nothing`;
  return NextResponse.json({ ok: true });
});

export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get('unsubscribe') || '';
  if (t) await db()`delete from newsletter_subscribers where unsubscribe_token = ${t}`;
  return new Response('<!doctype html><meta charset="utf-8"><body style="background:#08090D;color:#eee;font-family:system-ui;padding:40px">Vous êtes désinscrit(e) de la newsletter. <a style="color:#E63946" href="/">Retour à la boutique</a>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
