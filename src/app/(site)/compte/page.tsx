import type { Metadata } from 'next';
import Link from 'next/link';
import { Package, KeyRound, Wallet, ArrowRight } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { db, num } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { money, dateFr, ORDER_STATUS } from '@/lib/format';
import { ProfileForm, PasswordForm } from '@/components/site/AccountForms';

export const metadata: Metadata = { title: 'Mon compte', robots: { index: false } };

export default async function AccountPage() {
  const u = (await getCurrentUser())!;
  const s = await getSettings();
  const [[stats], recent] = await Promise.all([
    db()<{ orders: number; products: number; spent: string }[]>`
      select count(distinct o.id)::int as orders, coalesce(sum(oi.delivered_qty) filter (where o.payment_status = 'paid'), 0)::int as products,
             coalesce((select sum(total) from orders where user_id = ${u.id} and payment_status = 'paid' and not is_test), 0) as spent
      from orders o left join order_items oi on oi.order_id = o.id where o.user_id = ${u.id}`,
    db()<{ order_number: string; status: string; total: string; currency: string; created_at: string }[]>`
      select order_number, status, total, currency, created_at from orders where user_id = ${u.id} order by created_at desc limit 4`,
  ]);
  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-3">
        {[[Package, 'Commandes', String(stats.orders)], [KeyRound, 'Produits livrés', String(stats.products)], [Wallet, 'Total dépensé', money(num(stats.spent), s.store.currency)]].map(([I, k, v]) => {
          const Icon = I as typeof Package;
          return <div key={k as string} className="card p-5"><Icon className="h-5 w-5 text-accent" /><p className="mt-3 font-display text-2xl font-bold">{v as string}</p><p className="text-xs uppercase tracking-wider text-muted">{k as string}</p></div>;
        })}
      </div>
      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-semibold uppercase">Commandes récentes</h2><Link href="/compte/commandes" className="flex items-center gap-1 text-sm text-white/70 hover:text-white">Tout voir <ArrowRight className="h-4 w-4" /></Link></div>
        {recent.length ? (
          <ul className="divide-y divide-white/[0.06]">
            {recent.map((o) => (
              <li key={o.order_number}><Link href={`/compte/commandes/${o.order_number}`} className="flex flex-wrap items-center justify-between gap-3 py-3 hover:text-accent">
                <span className="font-mono text-sm">{o.order_number}</span><span className="text-xs text-muted">{dateFr(o.created_at)}</span>
                <span className={`chip tone-${ORDER_STATUS[o.status]?.tone}`}>{ORDER_STATUS[o.status]?.label}</span><span className="font-semibold">{money(num(o.total), o.currency)}</span>
              </Link></li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Aucune commande pour l&apos;instant. <Link href="/boutique" className="text-white underline">Découvrir la boutique</Link></p>}
      </section>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-6"><h2 className="mb-4 font-display text-lg font-semibold uppercase">Informations personnelles</h2><ProfileForm firstName={u.first_name} lastName={u.last_name} email={u.email} /></section>
        <section className="card p-6"><h2 className="mb-4 font-display text-lg font-semibold uppercase">Sécurité</h2><PasswordForm /><p className="mt-4 text-xs text-muted">Membre depuis le {dateFr(u.created_at)}.</p></section>
      </div>
    </div>
  );
}
