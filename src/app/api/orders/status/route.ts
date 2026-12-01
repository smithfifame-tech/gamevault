import { NextResponse } from 'next/server';
import { apiRoute, HttpError } from '@/lib/security';
import { canViewOrder, getFullOrder } from '@/lib/orders';
import { getCurrentUser } from '@/lib/auth';
import { refreshOrderPayment } from '@/lib/payments';

export const dynamic = 'force-dynamic';

/** Statut d'une commande pour l'actualisation automatique de la page de confirmation. */
export const GET = apiRoute(async (req) => {
  const u = new URL(req.url);
  let order = await getFullOrder({ number: u.searchParams.get('order') ?? '' });
  if (!order || !canViewOrder(order, await getCurrentUser(), u.searchParams.get('t'))) throw new HttpError(404, 'Commande introuvable.');
  if (order.payment_status === 'pending' && !order.is_test) {
    await refreshOrderPayment(order.id);
    order = (await getFullOrder({ id: order.id }))!;
  }
  return NextResponse.json({ ok: true, status: order.status, payment_status: order.payment_status });
});
