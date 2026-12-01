import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { assertNotRateLimited, getCurrentUser, hashPassword, passwordPolicy, recordAttempt, startSession } from '@/lib/auth';
import { cartItemSchema, createOrder } from '@/lib/orders';
import { initPayment } from '@/lib/payments';
import { getPaymentMode } from '@/lib/mode';
import { emailSchema, nameSchema, phoneSchema } from '@/lib/validation';
import { sendAccountCreatedEmail, sendOrderCreatedEmail } from '@/lib/emails';

const schema = z.object({
  items: z.array(cartItemSchema).min(1, 'Votre panier est vide.').max(30),
  coupon: z.string().max(40).default(''),
  email: emailSchema, firstName: nameSchema, lastName: nameSchema, phone: phoneSchema.default(''),
  createAccount: z.boolean().default(false), password: z.string().max(200).default(''),
  acceptTerms: z.literal(true, { errorMap: () => ({ message: 'Veuillez accepter les CGV et la politique de remboursement.' }) }),
});

export const POST = apiRoute(async (req) => {
  const ip = clientIp(req);
  const d = schema.parse(await readJson(req));
  await assertNotRateLimited('checkout', d.email, ip);
  const mode = await getPaymentMode();
  if (mode === 'none') throw new HttpError(503, 'Le paiement en ligne n\'est pas encore ouvert. Revenez bientôt ou contactez le support.');
  if (mode === 'saspay' && !d.phone) throw new HttpError(422, 'Indiquez le numéro Mobile Money qui servira au paiement.');

  let user = await getCurrentUser();
  let newAccount = false;
  if (!user && d.createAccount) {
    const pol = passwordPolicy(d.password);
    if (pol) throw new HttpError(422, pol);
    const exists = await db()`select 1 from users where email = ${d.email}`;
    if (exists.length) throw new HttpError(409, 'Un compte existe déjà avec cette adresse : connectez-vous pour retrouver la commande dans votre espace.');
    const [u] = await db()<{ id: number }[]>`insert into users (email, password_hash, first_name, last_name)
      values (${d.email}, ${await hashPassword(d.password)}, ${d.firstName}, ${d.lastName}) returning id`;
    await startSession({ id: Number(u.id), role: 'customer', must_change_password: false });
    user = { id: Number(u.id), email: d.email, first_name: d.firstName, last_name: d.lastName, role: 'customer', must_change_password: false, created_at: new Date().toISOString() };
    newAccount = true;
  }

  const order = await createOrder({
    items: d.items, coupon: d.coupon, email: user?.email ?? d.email, firstName: d.firstName, lastName: d.lastName,
    phone: d.phone, userId: user?.id ?? null, ip, isTest: mode === 'test',
  });
  await recordAttempt('checkout', d.email, ip, true);
  after(async () => {
    if (newAccount) await sendAccountCreatedEmail({ email: d.email, first_name: d.firstName }).catch(() => {});
    await sendOrderCreatedEmail(order.id).catch(() => {});
  });

  try {
    const pay = await initPayment(order.order_number, order.access_token);
    return NextResponse.json({ ok: true, order: order.order_number, redirectUrl: pay.redirectUrl });
  } catch (e) {
    // La commande existe : le client pourra relancer le paiement depuis la page de suivi
    const msg = e instanceof HttpError ? e.message : 'Paiement momentanément indisponible.';
    return NextResponse.json({ ok: true, order: order.order_number, redirectUrl: `/paiement/retour?order=${encodeURIComponent(order.order_number)}&t=${encodeURIComponent(order.access_token)}`, paymentError: msg });
  }
});
