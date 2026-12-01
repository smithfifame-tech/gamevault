import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';
import { fulfillOrder } from '@/lib/delivery';
import { refreshOrderPayment } from '@/lib/payments';
import { getFullOrder } from '@/lib/orders';
import { sendDeliveryEmail, sendOrderCreatedEmail, sendPaymentConfirmedEmail } from '@/lib/emails';

export const POST = apiRoute<{ params: Promise<{ id: string }> }>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const d = z.object({
    action: z.enum(['verify_payment', 'retry_delivery', 'resend_delivery', 'resend_confirmation', 'mark_refunded', 'cancel']),
    note: z.string().trim().max(300).default(''),
  }).parse(await readJson(req));
  const order = await getFullOrder({ id });
  if (!order) throw new HttpError(404, 'Commande introuvable.');
  let message = 'Action effectuée.';
  switch (d.action) {
    case 'verify_payment': {
      const r = await refreshOrderPayment(id);
      message = r ? `Vérification SaaSPay : ${r.outcome}.` : 'Aucune transaction SaaSPay ouverte à vérifier (ou paiement toujours en attente).';
      break;
    }
    case 'retry_delivery': {
      if (order.payment_status !== 'paid') throw new HttpError(409, 'La commande n\'est pas payée : aucune livraison possible.');
      const r = await db().begin((sql) => fulfillOrder(id, sql));
      if (r.newlyDelivered) await sendDeliveryEmail(id).catch(() => {});
      message = r.complete ? `Commande livrée (${r.newlyDelivered} nouveau(x) élément(s)).` : `Toujours ${r.awaiting} élément(s) en attente de stock.`;
      break;
    }
    case 'resend_delivery':
      if (order.payment_status !== 'paid') throw new HttpError(409, 'Commande non payée.');
      await sendDeliveryEmail(id); message = 'E-mail de livraison renvoyé.'; break;
    case 'resend_confirmation':
      await (order.payment_status === 'paid' ? sendPaymentConfirmedEmail(id) : sendOrderCreatedEmail(id)); message = 'E-mail de confirmation renvoyé.'; break;
    case 'mark_refunded':
      if (order.payment_status !== 'paid') throw new HttpError(409, 'Seule une commande payée peut être marquée remboursée.');
      await db()`update orders set status = 'refunded', payment_status = 'refunded', updated_at = now() where id = ${id}`;
      await db()`update order_items set delivery_status = 'revoked' where order_id = ${id}`;
      await db()`insert into delivery_logs (order_id, event, message) values (${id}, 'refunded', ${`Remboursement enregistré par l'administrateur (à effectuer dans le tableau de bord SaaSPay). ${d.note}`})`;
      message = 'Commande marquée remboursée. Téléchargements révoqués ; les clés déjà révélées restent à invalider auprès du fournisseur si possible.';
      break;
    case 'cancel':
      if (order.payment_status === 'paid') throw new HttpError(409, 'Commande payée : utilisez « Marquer remboursée ».');
      await db()`update orders set status = 'cancelled', updated_at = now() where id = ${id}`;
      await db()`update payment_transactions set status = 'cancelled', updated_at = now() where order_id = ${id} and status in ('created','pending')`;
      await db()`insert into delivery_logs (order_id, event, message) values (${id}, 'cancelled', ${`Commande annulée par l'administrateur. ${d.note}`})`;
      message = 'Commande annulée.';
      break;
  }
  await logActivity(a.id, `order_${d.action}`, order.order_number, clientIp(req));
  return NextResponse.json({ ok: true, message });
});
