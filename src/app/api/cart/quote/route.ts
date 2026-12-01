import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiRoute, readJson } from '@/lib/security';
import { cartItemSchema, quoteCart } from '@/lib/orders';
import { getPaymentMode } from '@/lib/mode';

export const dynamic = 'force-dynamic';

export const POST = apiRoute(async (req) => {
  const d = z.object({ items: z.array(cartItemSchema).max(30), coupon: z.string().max(40).default('') }).parse(await readJson(req));
  const quote = await quoteCart(d.items, d.coupon);
  return NextResponse.json({ ok: true, quote, mode: await getPaymentMode() });
});
