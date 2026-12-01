import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db, num } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { money, dateFr, ORDER_STATUS } from '@/lib/format';
import { AdminTitle, Stat, Table, Badge } from '@/components/admin/ui';
import { ActionButton } from '@/components/admin/ActionButton';

export default async function AdminCustomer({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const me = await getCurrentUser();
  const [u] = Number.isInteger(id) ? await db()<{ id: number; email: string; first_name: string; last_name: string; role: string; is_active: boolean; created_at: string; last_login_at: string | null }[]>`
    select id, email, first_name, last_name, role, is_active, created_at, last_login_at from users where id = ${id}` : [];
  if (!u) notFound();
  const orders = await db()<{ id: number; order_number: string; status: string; total: string; currency: string; created_at: string; is_test: boolean; payment_status: string }[]>`
    select id, order_number, status, total, currency, created_at, is_test, payment_status from orders where user_id = ${id} order by created_at desc`;
  const paid = orders.filter((o) => o.payment_status === 'paid' && !o.is_test);
  const spent = paid.reduce((a, o) => a + num(o.total), 0);
  const cur = orders[0]?.currency ?? 'XOF';
  return (
    <>
      <AdminTitle title={`${u.first_name} ${u.last_name}`} sub={u.email}>
        {me?.id !== Number(u.id) && <ActionButton path={`/api/admin/users/${u.id}`} method="PATCH" body={{ is_active: !u.is_active }} label={u.is_active ? 'Désactiver le compte' : 'Réactiver le compte'} variant={u.is_active ? 'danger' : 'ghost'} confirm={u.is_active ? 'Désactiver ce compte ? Le client ne pourra plus se connecter.' : undefined} />}
        {me?.id !== Number(u.id) && <ActionButton path={`/api/admin/users/${u.id}`} method="PATCH" body={{ role: u.role === 'admin' ? 'customer' : 'admin' }} label={u.role === 'admin' ? 'Retirer le rôle admin' : 'Nommer administrateur'} confirm="Modifier le rôle de ce compte ?" />}
      </AdminTitle>
      <div className="grid gap-3 sm:grid-cols-4">
        <Stat label="Commandes" value={String(orders.length)} /><Stat label="Payées" value={String(paid.length)} /><Stat label="Total payé" value={money(spent, cur)} /><Stat label="Panier moyen" value={money(paid.length ? spent / paid.length : 0, cur)} />
      </div>
      <p className="my-4 text-xs text-muted">Inscrit le {dateFr(u.created_at)} · dernière connexion {dateFr(u.last_login_at, true)} · {u.role === 'admin' ? 'administrateur' : 'client'} · {u.is_active ? 'actif' : 'désactivé'}</p>
      <Table head={['Commande', 'Date', 'Total', 'Statut']} empty={!orders.length}>
        {orders.map((o) => <tr key={o.id}><td className="px-4 py-3"><Link href={`/admin/commandes/${o.id}`} className="font-mono text-xs hover:text-accent">{o.order_number}</Link>{o.is_test && <> <Badge tone="warn">test</Badge></>}</td><td className="px-4 py-3 text-xs">{dateFr(o.created_at, true)}</td><td className="px-4 py-3">{money(num(o.total), o.currency)}</td><td className="px-4 py-3"><Badge tone={ORDER_STATUS[o.status]?.tone}>{ORDER_STATUS[o.status]?.label}</Badge></td></tr>)}
      </Table>
    </>
  );
}
