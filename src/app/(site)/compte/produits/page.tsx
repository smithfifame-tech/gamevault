import type { Metadata } from 'next';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';
import { getFullOrder } from '@/lib/orders';
import { db } from '@/lib/db';
import { OrderDelivery } from '@/components/site/OrderDelivery';
import { dateFr } from '@/lib/format';

export const metadata: Metadata = { title: 'Mes produits numériques', robots: { index: false } };

export default async function ProductsPage() {
  const u = (await getCurrentUser())!;
  const ids = await db()<{ id: number }[]>`select id from orders where user_id = ${u.id} and payment_status = 'paid' order by paid_at desc limit 50`;
  const orders = (await Promise.all(ids.map((r) => getFullOrder({ id: Number(r.id) })))).filter(Boolean);
  const events = await db()<{ created_at: string; outcome: string; filename: string | null; order_number: string }[]>`
    select e.created_at, e.outcome, f.filename, o.order_number from download_events e
    join orders o on o.id = e.order_id left join digital_files f on f.id = e.file_id
    where o.user_id = ${u.id} order by e.created_at desc limit 30`;
  const outcome: Record<string, string> = { success: 'Téléchargé', token_expired: 'Lien expiré', token_reused: 'Lien déjà utilisé', limit_reached: 'Limite atteinte', not_authorized: 'Refusé', file_unavailable: 'Fichier indisponible' };
  return (
    <div className="space-y-10">
      <section>
        <h2 className="mb-2 font-display text-xl font-semibold uppercase">Mes clés et téléchargements</h2>
        <p className="mb-6 text-sm text-muted">Vos clés sont masquées par défaut : affichez-les uniquement au moment de les activer.</p>
        {!orders.length && <div className="card p-8 text-center text-sm text-muted">Aucun produit livré pour l&apos;instant. <Link href="/boutique" className="text-white underline">Découvrir la boutique</Link></div>}
        <div className="space-y-8">
          {orders.map((o) => (
            <div key={o!.id}>
              <p className="mb-3 text-xs uppercase tracking-wider text-muted">Commande <Link href={`/compte/commandes/${o!.order_number}`} className="font-mono text-white hover:text-accent">{o!.order_number}</Link> · {dateFr(o!.paid_at)}{o!.is_test ? ' · test' : ''}</p>
              <OrderDelivery order={o!} />
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-4 font-display text-xl font-semibold uppercase">Historique des téléchargements</h2>
        {events.length ? (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wider text-muted"><tr><th className="p-4">Date</th><th className="p-4">Fichier</th><th className="p-4">Commande</th><th className="p-4">Résultat</th></tr></thead>
              <tbody className="divide-y divide-white/[0.06]">
                {events.map((e, i) => <tr key={i}><td className="p-4 text-white/70">{dateFr(e.created_at, true)}</td><td className="p-4">{e.filename ?? '—'}</td><td className="p-4 font-mono text-xs">{e.order_number}</td><td className="p-4">{outcome[e.outcome] ?? e.outcome}</td></tr>)}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-muted">Aucun téléchargement pour le moment.</p>}
      </section>
    </div>
  );
}
