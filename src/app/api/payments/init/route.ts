import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiRoute, readJson } from '@/lib/security';
import { initPayment } from '@/lib/payments';

export const POST = apiRoute(async (req) => {
  const d = z.object({ order: z.string().max(40), t: z.string().max(100) }).parse(await readJson(req));
  const r = await initPayment(d.order, d.t);
  return NextResponse.json({ ok: true, redirectUrl: r.redirectUrl });
});
