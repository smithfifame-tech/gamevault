import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, HttpError, readJson } from '@/lib/security';
import { requireUser } from '@/lib/auth';

/** Avis vérifiés : réservés aux clients ayant payé ce produit ; publiés après modération. */
export const POST = apiRoute(async (req) => {
  const u = await requireUser();
  const d = z.object({ productId: z.number().int(), rating: z.number().int().min(1).max(5), comment: z.string().trim().min(5, 'Votre avis est trop court.').max(1500) }).parse(await readJson(req));
  const [o] = await db()<{ order_id: number }[]>`
    select o.id as order_id from orders o join order_items oi on oi.order_id = o.id
    where o.user_id = ${u.id} and o.payment_status = 'paid' and not o.is_test and oi.product_id = ${d.productId} limit 1`;
  if (!o) throw new HttpError(403, 'Seuls les clients ayant acheté ce produit peuvent laisser un avis.');
  await db()`insert into reviews (product_id, user_id, order_id, rating, comment) values (${d.productId}, ${u.id}, ${o.order_id}, ${d.rating}, ${d.comment})
             on conflict (product_id, user_id) do update set rating = excluded.rating, comment = excluded.comment, status = 'pending', created_at = now()`;
  return NextResponse.json({ ok: true });
});
