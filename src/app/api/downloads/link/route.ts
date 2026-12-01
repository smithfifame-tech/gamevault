import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { canViewOrder, getFullOrder } from '@/lib/orders';
import { getCurrentUser } from '@/lib/auth';
import { createDownloadLink } from '@/lib/delivery';

export const POST = apiRoute(async (req) => {
  const d = z.object({ order: z.string().max(40), t: z.string().max(100).optional(), itemId: z.number().int(), fileId: z.number().int() }).parse(await readJson(req));
  const order = await getFullOrder({ number: d.order });
  if (!order || !canViewOrder(order, await getCurrentUser(), d.t)) throw new HttpError(404, 'Commande introuvable.');
  const link = await createDownloadLink(order, d.itemId, d.fileId, clientIp(req), req.headers.get('user-agent') || '');
  return NextResponse.json({ ok: true, ...link });
});
