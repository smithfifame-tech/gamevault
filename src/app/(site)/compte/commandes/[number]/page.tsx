import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { getFullOrder } from '@/lib/orders';
import { db } from '@/lib/db';
import { OrderDelivery } from '@/components/site/OrderDelivery';
import { PendingWatcher, RetryPayment } from '@/components/site/DeliveryClient';
import { money, dateFr, ORDER_STATUS, PAYMENT_STATUS } from '@/lib/format';

export const metadata: Metadata = { title: 'Détail de commande', robots: { index: false } };

export default async function OrderDetail({ params }: { params: Promise<{ number: string }> }) {
  const u = (await getCurrentUser())!;
  const order = await getFullOrder({ number: (await params).number });
  if (!order || order.user_id !== u.id) notFound();
  const logs = await db()<{ event: string; message: string; created_at: string }[]>`
    select event, message, created_at from delivery_logs where order_id = ${order.id} order by created_at, id`;
  const canPay = !['paid', 'refunded'].includes(order.payment_status) && !['cancelled', 'refunded'].includes(order.status);
  return (
    <section className="space-y-6">
      <Link href="/compte/commandes" className="inline-flex items-center gap-1 text-sm text-muted hover:text-white"><ChevronLeft className="h-4 w-4" />Mes commandes</Link>
      <div className="card flex flex-wrap items-start justify-between gap-4 p-6">
        <div>
          <p className="font-mono text-xl font-bold">{order.order_number}</p>
          <p className="text-sm text-muted">Passée le {dateFr(order.created_at, true)}{order.paid_at ? ` · payée le ${dateFr(order.paid_at, true)}` : ''}</p>
          <div className="mt-3 flex flex-wrap gap-2"><span className={`chip tone-${ORDER_STATUS[order.status]?.tone}`}>{ORDER_STATUS[order.status]?.label}</span><span className={`chip tone-${PAYMENT_STATUS[order.payment_status]?.tone}`}>{PAYMENT_STATUS[order.payment_status]?.label}</span>{order.is_test && <span className="chip tone-warn">Commande de test</span>}</div>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-bold">{money(order.total, order.currency)}</p>
          {order.discount > 0 && <p className="text-xs text-emerald-300">dont −{money(order.discount, order.currency)} ({order.coupon_code})</p>}
        </div>
        {order.payment_status === 'pending' && <div className="w-full"><PendingWatcher order={order.order_number} /></div>}
        {canPay && <div className="w-full"><RetryPayment order={order.order_number} token={order.access_token} /></div>}
      </div>
      <OrderDelivery order={order} />
      <details className="card p-5">
        <summary className="cursor-pointer font-display text-sm font-semibold uppercase tracking-wider">Suivi de la commande</summary>
        <ol className="mt-4 space-y-3 border-l border-white/10 pl-5">
          {logs.map((l, i) => <li key={i} className="relative text-sm"><span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full bg-accent" /><span className="text-white/85">{l.message}</span><span className="block text-xs text-muted">{dateFr(l.created_at, true)}</span></li>)}
        </ol>
      </details>
    </section>
  );
}
