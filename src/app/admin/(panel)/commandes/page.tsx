import Link from 'next/link';
import { db, num } from '@/lib/db';
import { money, dateFr, ORDER_STATUS, PAYMENT_STATUS } from '@/lib/format';
import { AdminTitle, Table, Badge } from '@/components/admin/ui';

type SP = Promise<{ statut?: string; q?: string; test?: string; stock?: string }>;

export default async function AdminOrders({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const sql = db();
  const q = (sp.q ?? '').trim().slice(0, 80);
  const rows = await sql<{ id: number; order_number: string; email: string; first_name: string; last_name: string; status: string; payment_status: string; total: string; currency: string; created_at: string; is_test: boolean; items: string; ref: string | null }[]>`
    select o.id, o.order_number, o.email, o.first_name, o.last_name, o.status, o.payment_status, o.total, o.currency, o.created_at, o.is_test,
      (select string_agg(title || ' ×' || quantity, ', ') from order_items where order_id = o.id) as items,
      (select provider_tx_id from payment_transactions where order_id = o.id order by created_at desc limit 1) as ref
    from orders o
    where true
      ${sp.statut ? sql`and o.status = ${sp.statut}` : sql``}
      ${sp.test === '0' ? sql`and not o.is_test` : sp.test === '1' ? sql`and o.is_test` : sql``}
      ${sp.stock === '1' ? sql`and exists (select 1 from order_items oi where oi.order_id = o.id and oi.delivery_status = 'awaiting_stock')` : sql``}
      ${q ? sql`and (o.order_number ilike ${'%' + q + '%'} or o.email ilike ${'%' + q + '%'} or exists (select 1 from payment_transactions t where t.order_id = o.id and (t.provider_tx_id ilike ${'%' + q + '%'} or t.public_id ilike ${'%' + q + '%'})))` : sql``}
    order by o.created_at desc limit 200`;
  return (
    <>
      <AdminTitle title="Commandes" sub={`${rows.length} commande(s) affichée(s)`} />
      <form className="mb-5 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="N° commande, e-mail, référence de transaction…" className="field w-72 py-2 text-sm" />
        <select name="statut" defaultValue={sp.statut ?? ''} className="field w-auto py-2 text-sm"><option value="">Tous statuts</option>{Object.entries(ORDER_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <select name="test" defaultValue={sp.test ?? ''} className="field w-auto py-2 text-sm"><option value="">Réelles et tests</option><option value="0">Réelles</option><option value="1">Tests</option></select>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 px-3 text-sm"><input type="checkbox" name="stock" value="1" defaultChecked={sp.stock === '1'} />En attente de stock</label>
        <button className="btn-ghost btn-sm">Filtrer</button>
      </form>
      <Table head={['Commande', 'Client', 'Produits', 'Total', 'Commande', 'Paiement', 'Réf. transaction']} empty={!rows.length}>
        {rows.map((o) => (
          <tr key={o.id} className="hover:bg-white/[0.02]">
            <td className="px-4 py-3"><Link href={`/admin/commandes/${o.id}`} className="font-mono text-xs font-semibold hover:text-accent">{o.order_number}</Link>{o.is_test && <> <Badge tone="warn">test</Badge></>}<p className="text-[11px] text-muted">{dateFr(o.created_at, true)}</p></td>
            <td className="px-4 py-3"><p>{o.first_name} {o.last_name}</p><p className="text-xs text-muted">{o.email}</p></td>
            <td className="max-w-[240px] truncate px-4 py-3 text-xs text-white/70">{o.items}</td>
            <td className="px-4 py-3 font-semibold">{money(num(o.total), o.currency)}</td>
            <td className="px-4 py-3"><Badge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label}</Badge></td>
            <td className="px-4 py-3"><Badge tone={PAYMENT_STATUS[o.payment_status]?.tone}>{PAYMENT_STATUS[o.payment_status]?.label}</Badge></td>
            <td className="px-4 py-3 font-mono text-[11px] text-muted">{o.ref ?? '—'}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
