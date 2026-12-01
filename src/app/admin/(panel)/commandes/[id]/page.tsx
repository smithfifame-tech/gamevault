import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db, num } from '@/lib/db';
import { getFullOrder } from '@/lib/orders';
import { money, dateFr, ORDER_STATUS, PAYMENT_STATUS, DELIVERY_STATUS } from '@/lib/format';
import { AdminTitle, Table, Badge } from '@/components/admin/ui';
import { ActionButton } from '@/components/admin/ActionButton';

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const order = Number.isInteger(id) ? await getFullOrder({ id }) : null;
  if (!order) notFound();
  const [txs, logs, downloads, keys, emails] = await Promise.all([
    db()<{ public_id: string; provider: string; status: string; amount: string; currency: string; provider_tx_id: string | null; failure_reason: string | null; created_at: string; updated_at: string }[]>`
      select public_id, provider, status, amount, currency, provider_tx_id, failure_reason, created_at, updated_at from payment_transactions where order_id = ${id} order by created_at`,
    db()<{ event: string; message: string; created_at: string }[]>`select event, message, created_at from delivery_logs where order_id = ${id} order by created_at, id`,
    db()<{ outcome: string; ip: string; created_at: string; filename: string | null }[]>`
      select e.outcome, e.ip, e.created_at, f.filename from download_events e left join digital_files f on f.id = e.file_id where e.order_id = ${id} order by e.created_at desc limit 50`,
    db()<{ order_item_id: number; key_hint: string; platform: string; delivered_at: string }[]>`
      select k.order_item_id, k.key_hint, k.platform, k.delivered_at from license_keys k join order_items oi on oi.id = k.order_item_id where oi.order_id = ${id}`,
    db()<{ template: string; status: string; error: string; updated_at: string }[]>`select template, status, error, updated_at from email_logs where order_id = ${id} order by updated_at desc`,
  ]);
  const paid = order.payment_status === 'paid';
  const hasSaspayOpen = txs.some((t) => t.provider === 'saspay' && ['created', 'pending'].includes(t.status));
  return (
    <>
      <AdminTitle title={order.order_number} sub={`${dateFr(order.created_at, true)}${order.is_test ? ' · COMMANDE DE TEST' : ''}`}>
        {hasSaspayOpen && <ActionButton path={`/api/admin/orders/${id}`} body={{ action: 'verify_payment' }} label="Vérifier auprès de SaaSPay" />}
        {paid && <ActionButton path={`/api/admin/orders/${id}`} body={{ action: 'retry_delivery' }} label="Relancer la livraison" />}
        {paid && <ActionButton path={`/api/admin/orders/${id}`} body={{ action: 'resend_delivery' }} label="Renvoyer l'e-mail de livraison" />}
        <ActionButton path={`/api/admin/orders/${id}`} body={{ action: 'resend_confirmation' }} label="Renvoyer la confirmation" />
        {paid && <ActionButton path={`/api/admin/orders/${id}`} body={{ action: 'mark_refunded' }} label="Marquer remboursée" variant="danger" confirm="Le remboursement a-t-il bien été effectué dans le tableau de bord SaaSPay ? Les téléchargements seront révoqués." />}
        {!paid && !['cancelled', 'refunded'].includes(order.status) && <ActionButton path={`/api/admin/orders/${id}`} body={{ action: 'cancel' }} label="Annuler" variant="danger" confirm="Annuler cette commande non payée ?" />}
      </AdminTitle>
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card space-y-2 p-5 text-sm">
          <h2 className="mb-2 font-display font-semibold uppercase">Client</h2>
          <p className="font-semibold">{order.first_name} {order.last_name}</p>
          <p className="text-white/70">{order.email}</p>{order.phone && <p className="text-white/70">{order.phone}</p>}
          {order.user_id ? <Link href={`/admin/clients/${order.user_id}`} className="text-accent">Voir le compte client →</Link> : <p className="text-xs text-muted">Commande sans compte (invité)</p>}
        </section>
        <section className="card space-y-2 p-5 text-sm">
          <h2 className="mb-2 font-display font-semibold uppercase">Statut</h2>
          <div className="flex flex-wrap gap-2"><Badge tone={ORDER_STATUS[order.status]?.tone}>{ORDER_STATUS[order.status]?.label}</Badge><Badge tone={PAYMENT_STATUS[order.payment_status]?.tone}>{PAYMENT_STATUS[order.payment_status]?.label}</Badge></div>
          <p className="text-white/70">Payée : {dateFr(order.paid_at, true)}</p><p className="text-white/70">Livrée : {dateFr(order.delivered_at, true)}</p>
        </section>
        <section className="card space-y-1 p-5 text-sm">
          <h2 className="mb-2 font-display font-semibold uppercase">Montants</h2>
          <p className="flex justify-between"><span className="text-muted">Sous-total</span>{money(order.subtotal, order.currency)}</p>
          {order.discount > 0 && <p className="flex justify-between"><span className="text-muted">Réduction ({order.coupon_code})</span>−{money(order.discount, order.currency)}</p>}
          <p className="flex justify-between pt-2 text-lg font-bold"><span>Total</span>{money(order.total, order.currency)}</p>
        </section>
      </div>
      <h2 className="mb-3 mt-8 font-display font-semibold uppercase">Produits</h2>
      <Table head={['Produit', 'Plateforme', 'Qté', 'Prix', 'Livraison', 'Clés délivrées / téléchargements']}>
        {order.items.map((i) => (
          <tr key={i.id}>
            <td className="px-4 py-3">{i.product_id ? <Link href={`/admin/produits/${i.product_id}`} className="hover:text-accent">{i.title}</Link> : i.title}</td>
            <td className="px-4 py-3">{i.platform}</td><td className="px-4 py-3">{i.quantity}</td><td className="px-4 py-3">{money(i.line_total, order.currency)}</td>
            <td className="px-4 py-3"><Badge tone={DELIVERY_STATUS[i.delivery_status]?.tone}>{paid ? DELIVERY_STATUS[i.delivery_status]?.label : 'Non payée'}</Badge></td>
            <td className="px-4 py-3 font-mono text-xs">{i.product_type === 'key' ? keys.filter((k) => Number(k.order_item_id) === i.id).map((k) => k.key_hint).join(' ') || '—' : `${i.downloads_used} téléchargement(s)`}</td>
          </tr>
        ))}
      </Table>
      <h2 className="mb-3 mt-8 font-display font-semibold uppercase">Transactions de paiement</h2>
      <Table head={['Référence interne', 'Prestataire', 'Réf. prestataire', 'Montant', 'Statut', 'Mise à jour']} empty={!txs.length}>
        {txs.map((t) => (
          <tr key={t.public_id}>
            <td className="px-4 py-3 font-mono text-xs">{t.public_id}</td><td className="px-4 py-3">{t.provider === 'test' ? 'Test (simulé)' : 'SaaSPay'}</td>
            <td className="px-4 py-3 font-mono text-xs">{t.provider_tx_id ?? '—'}</td><td className="px-4 py-3">{money(num(t.amount), t.currency)}</td>
            <td className="px-4 py-3"><Badge tone={t.status === 'succeeded' ? 'ok' : t.status === 'failed' ? 'bad' : 'warn'}>{t.status}</Badge>{t.failure_reason && <p className="mt-1 text-xs text-muted">{t.failure_reason}</p>}</td>
            <td className="px-4 py-3 text-xs text-muted">{dateFr(t.updated_at, true)}</td>
          </tr>
        ))}
      </Table>
      <div className="mt-8 grid gap-6 xl:grid-cols-3">
        <section>
          <h2 className="mb-3 font-display font-semibold uppercase">Journal de livraison</h2>
          <ol className="card space-y-3 p-5 text-sm">{logs.map((l, i) => <li key={i}><span className="font-mono text-[11px] text-accent">{l.event}</span><p className="text-white/80">{l.message}</p><p className="text-[11px] text-muted">{dateFr(l.created_at, true)}</p></li>)}</ol>
        </section>
        <section>
          <h2 className="mb-3 font-display font-semibold uppercase">Téléchargements</h2>
          <ul className="card space-y-2 p-5 text-xs">{downloads.length ? downloads.map((d, i) => <li key={i} className="flex justify-between gap-2"><span>{d.filename ?? '—'} · {d.outcome}</span><span className="text-muted">{d.ip} · {dateFr(d.created_at, true)}</span></li>) : <li className="text-muted">Aucun.</li>}</ul>
        </section>
        <section>
          <h2 className="mb-3 font-display font-semibold uppercase">E-mails</h2>
          <ul className="card space-y-2 p-5 text-xs">{emails.length ? emails.map((e, i) => <li key={i}><span className="font-semibold">{e.template}</span> · <Badge tone={e.status === 'sent' ? 'ok' : e.status === 'failed' ? 'bad' : 'warn'}>{e.status}</Badge><p className="text-muted">{e.error}</p></li>) : <li className="text-muted">Aucun.</li>}</ul>
        </section>
      </div>
    </>
  );
}
