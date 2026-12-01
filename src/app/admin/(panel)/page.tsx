import Link from 'next/link';
import { AlertTriangle, CheckCircle2, FlaskConical } from 'lucide-react';
import { db, num } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { getPaymentMode, saspayConfig } from '@/lib/mode';
import { mailTransportName } from '@/lib/mailer';
import { money, dateFr, ORDER_STATUS } from '@/lib/format';
import { AdminTitle, Stat, Table, Badge } from '@/components/admin/ui';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ test?: string }> }) {
  const includeTest = (await searchParams).test === '1';
  const s = await getSettings();
  const cur = s.store.currency;
  const mode = await getPaymentMode();
  const testFilter = includeTest ? db()`true` : db()`not is_test`;
  const [[k], daily, latest, lowStock, alerts] = await Promise.all([
    db()<Record<string, string>[]>`
      select coalesce(sum(total) filter (where payment_status = 'paid'), 0) as revenue,
             count(*)::int as orders,
             count(*) filter (where status = 'pending_payment')::int as pending,
             count(*) filter (where payment_status = 'paid')::int as paid,
             count(*) filter (where status = 'failed')::int as failed,
             (select count(*)::int from users where role = 'customer') as customers,
             (select count(*)::int from products where is_active) as products
      from orders where ${testFilter}`,
    db()<{ d: string; revenue: string; n: number }[]>`
      select to_char(g.d, 'YYYY-MM-DD') as d, coalesce(sum(o.total), 0) as revenue, count(o.id)::int as n
      from generate_series(current_date - 29, current_date, interval '1 day') g(d)
      left join orders o on o.paid_at::date = g.d::date and o.payment_status = 'paid' and ${includeTest ? db()`true` : db()`not o.is_test`}
      group by g.d order by g.d`,
    db()<{ id: number; order_number: string; email: string; total: string; currency: string; status: string; provider: string | null; provider_tx_id: string | null; created_at: string; is_test: boolean }[]>`
      select o.id, o.order_number, o.email, o.total, o.currency, o.status, o.created_at, o.is_test, t.provider, t.provider_tx_id
      from orders o left join lateral (select provider, provider_tx_id from payment_transactions where order_id = o.id order by created_at desc limit 1) t on true
      order by o.created_at desc limit 8`,
    db()<{ id: number; title: string; platform: string; n: number }[]>`
      select p.id, p.title, pf as platform, (select count(*)::int from license_keys k where k.product_id = p.id and k.platform = pf and k.status = 'available' and k.is_test = ${mode === 'test'}) as n
      from products p, unnest(p.platforms) pf where p.is_active and p.product_type = 'key'
      order by n asc, p.sort limit 6`,
    db()<{ order_id: number; event: string; message: string; created_at: string }[]>`
      select order_id, event, message, created_at from delivery_logs where event in ('payment_mismatch','duplicate_payment','awaiting_stock') order by created_at desc limit 5`,
  ]);
  const max = Math.max(1, ...daily.map((d) => num(d.revenue)));
  const total30 = daily.reduce((a, d) => a + num(d.revenue), 0);
  const ss = saspayConfig();
  return (
    <>
      <AdminTitle title="Tableau de bord" sub={`Données ${includeTest ? 'incluant' : 'hors'} commandes de test.`}>
        <Link href={includeTest ? '/admin' : '/admin?test=1'} className="btn-ghost btn-sm"><FlaskConical className="h-4 w-4" />{includeTest ? 'Masquer les tests' : 'Inclure les tests'}</Link>
        <Link href="/admin/produits/nouveau" className="btn-primary btn-sm">Ajouter un jeu</Link>
      </AdminTitle>

      <div className="mb-6 grid gap-3 md:grid-cols-2">
        <div className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${mode === 'saspay' ? 'border-emerald-400/25 bg-emerald-400/[0.06]' : 'border-amber-400/25 bg-amber-400/[0.06]'}`}>
          {mode === 'saspay' ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" /> : <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />}
          <p>{mode === 'saspay' ? <>Paiements <b>SaaSPay {ss.env === 'live' ? 'réels' : 'bac à sable'}</b> actifs. Webhook : <code className="text-xs">/api/webhooks/saspay</code></> : mode === 'test' ? <><b>Mode test</b> : SaaSPay n&apos;est pas configuré, les paiements sont simulés. <Link className="underline" href="/admin/parametres">Configurer</Link></> : <b>Paiement fermé</b>}</p>
        </div>
        <div className={`flex items-start gap-3 rounded-2xl border p-4 text-sm ${mailTransportName() !== 'none' ? 'border-emerald-400/25 bg-emerald-400/[0.06]' : 'border-amber-400/25 bg-amber-400/[0.06]'}`}>
          {mailTransportName() !== 'none' ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" /> : <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400" />}
          <p>{mailTransportName() !== 'none' ? <>E-mails envoyés via <b>{mailTransportName().toUpperCase()}</b>.</> : <>E-mails <b>non configurés</b> : ils sont journalisés mais pas envoyés. <Link className="underline" href="/admin/emails">Voir</Link></>}</p>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Chiffre d'affaires" value={money(num(k.revenue), cur)} hint={`${money(total30, cur)} sur 30 jours`} />
        <Stat label="Commandes" value={k.orders} hint={`${k.paid} payées`} />
        <Stat label="Clients" value={k.customers} />
        <Stat label="Produits actifs" value={k.products} />
        <Stat label="En attente de paiement" value={k.pending} tone={Number(k.pending) ? 'warn' : undefined} />
        <Stat label="Payées" value={k.paid} />
        <Stat label="Échouées" value={k.failed} tone={Number(k.failed) ? 'bad' : undefined} />
        <Stat label="Panier moyen" value={money(Number(k.paid) ? num(k.revenue) / Number(k.paid) : 0, cur)} />
      </div>

      <section className="card mt-6 p-6">
        <div className="mb-4 flex items-baseline justify-between"><h2 className="font-display font-semibold uppercase">Ventes — 30 derniers jours</h2><span className="text-xs text-muted">{daily.reduce((a, d) => a + d.n, 0)} commandes payées</span></div>
        <div className="flex h-44 items-end gap-1" role="img" aria-label="Graphique des ventes quotidiennes">
          {daily.map((d) => (
            <div key={d.d} className="group relative flex-1">
              <div className="w-full rounded-t bg-accent/70 transition group-hover:bg-accent" style={{ height: `${Math.max(2, (num(d.revenue) / max) * 160)}px` }} />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-panel2 px-2 py-1 text-[11px] shadow-card group-hover:block">{dateFr(d.d)} · {money(num(d.revenue), cur)} · {d.n}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted"><span>{dateFr(daily[0]?.d)}</span><span>Aujourd&apos;hui</span></div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display font-semibold uppercase">Dernières transactions</h2><Link href="/admin/commandes" className="text-sm text-muted hover:text-white">Toutes →</Link></div>
          <Table head={['Commande', 'Client', 'Montant', 'Statut', 'Réf. paiement']} empty={!latest.length}>
            {latest.map((o) => (
              <tr key={o.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3"><Link href={`/admin/commandes/${o.id}`} className="font-mono text-xs hover:text-accent">{o.order_number}</Link>{o.is_test && <Badge tone="warn">test</Badge>}<p className="text-[11px] text-muted">{dateFr(o.created_at, true)}</p></td>
                <td className="px-4 py-3 text-white/80">{o.email}</td>
                <td className="px-4 py-3 font-semibold">{money(num(o.total), o.currency)}</td>
                <td className="px-4 py-3"><Badge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label}</Badge></td>
                <td className="px-4 py-3 font-mono text-[11px] text-muted">{o.provider ? `${o.provider} · ${(o.provider_tx_id ?? '').slice(0, 18)}` : '—'}</td>
              </tr>
            ))}
          </Table>
        </section>
        <section className="space-y-6">
          <div>
            <h2 className="mb-3 font-display font-semibold uppercase">Stock de clés le plus bas {mode === 'test' && <span className="text-xs text-amber-300">(clés de test)</span>}</h2>
            <ul className="card divide-y divide-white/[0.06]">
              {lowStock.map((l) => <li key={`${l.id}${l.platform}`}><Link href={`/admin/produits/${l.id}#cles`} className="flex items-center justify-between p-3 text-sm hover:bg-white/[0.02]"><span className="truncate">{l.title} <span className="text-muted">· {l.platform}</span></span><Badge tone={l.n === 0 ? 'bad' : l.n <= 3 ? 'warn' : 'ok'}>{l.n}</Badge></Link></li>)}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 font-display font-semibold uppercase">Alertes</h2>
            {alerts.length ? <ul className="space-y-2">{alerts.map((a, i) => <li key={i}><Link href={`/admin/commandes/${a.order_id}`} className="card block p-3 text-xs text-white/80 hover:border-amber-400/30"><AlertTriangle className="mr-1.5 inline h-3.5 w-3.5 text-amber-400" />{a.message}<span className="block text-muted">{dateFr(a.created_at, true)}</span></Link></li>)}</ul> : <p className="card p-4 text-sm text-muted">Aucune anomalie de paiement ou de livraison.</p>}
          </div>
        </section>
      </div>
    </>
  );
}
