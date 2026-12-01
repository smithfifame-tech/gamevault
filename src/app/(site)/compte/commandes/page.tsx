import type { Metadata } from 'next';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { db, num } from '@/lib/db';
import { money, dateFr, ORDER_STATUS, PAYMENT_STATUS } from '@/lib/format';

export const metadata: Metadata = { title: 'Mes commandes', robots: { index: false } };

export default async function OrdersPage() {
  const u = (await getCurrentUser())!;
  const orders = await db()<{ order_number: string; status: string; payment_status: string; total: string; currency: string; created_at: string; items: number; is_test: boolean; titles: string }[]>`
    select o.order_number, o.status, o.payment_status, o.total, o.currency, o.created_at, o.is_test,
           (select count(*)::int from order_items where order_id = o.id) as items,
           (select string_agg(title, ', ' order by id) from order_items where order_id = o.id) as titles
    from orders o where o.user_id = ${u.id} order by o.created_at desc limit 200`;
  return (
    <section>
      <h2 className="mb-5 font-display text-xl font-semibold uppercase">Historique des commandes</h2>
      {!orders.length && <div className="card p-8 text-center text-sm text-muted">Aucune commande. <Link href="/boutique" className="text-white underline">Commencer mes achats</Link></div>}
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.order_number}>
            <Link href={`/compte/commandes/${o.order_number}`} className="card block p-5 transition hover:border-accent/40">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><p className="font-mono font-semibold">{o.order_number}{o.is_test && <span className="chip tone-warn ml-2">Test</span>}</p><p className="text-xs text-muted">{dateFr(o.created_at, true)} · {o.items} article{o.items > 1 ? 's' : ''}</p></div>
                <p className="font-display text-xl font-bold">{money(num(o.total), o.currency)}</p>
              </div>
              <p className="mt-2 truncate text-sm text-white/70">{o.titles}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className={`chip tone-${ORDER_STATUS[o.status]?.tone}`}>{ORDER_STATUS[o.status]?.label}</span>
                <span className={`chip tone-${PAYMENT_STATUS[o.payment_status]?.tone}`}>{PAYMENT_STATUS[o.payment_status]?.label}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
