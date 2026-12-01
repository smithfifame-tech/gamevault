import Link from 'next/link';
import { db, num } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { money, dateFr } from '@/lib/format';
import { AdminTitle, Table, Badge } from '@/components/admin/ui';

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').trim().slice(0, 80);
  const s = await getSettings();
  const sql = db();
  const rows = await sql<{ id: number; email: string; first_name: string; last_name: string; role: string; is_active: boolean; created_at: string; last_login_at: string | null; orders: number; spent: string }[]>`
    select u.id, u.email, u.first_name, u.last_name, u.role, u.is_active, u.created_at, u.last_login_at,
      (select count(*)::int from orders o where o.user_id = u.id) as orders,
      (select coalesce(sum(total), 0) from orders o where o.user_id = u.id and o.payment_status = 'paid' and not o.is_test) as spent
    from users u where true ${q ? sql`and (u.email ilike ${'%' + q + '%'} or u.first_name ilike ${'%' + q + '%'} or u.last_name ilike ${'%' + q + '%'})` : sql``}
    order by u.created_at desc limit 300`;
  return (
    <>
      <AdminTitle title="Clients" sub={`${rows.length} compte(s)`} />
      <form className="mb-5 flex gap-2"><input name="q" defaultValue={q} placeholder="Nom ou e-mail…" className="field w-72 py-2 text-sm" /><button className="btn-ghost btn-sm">Rechercher</button></form>
      <Table head={['Client', 'Inscription', 'Dernière connexion', 'Commandes', 'Total payé', 'Statut']} empty={!rows.length}>
        {rows.map((u) => (
          <tr key={u.id} className="hover:bg-white/[0.02]">
            <td className="px-4 py-3"><Link href={`/admin/clients/${u.id}`} className="font-semibold hover:text-accent">{u.first_name} {u.last_name}</Link><p className="text-xs text-muted">{u.email}</p></td>
            <td className="px-4 py-3 text-xs">{dateFr(u.created_at)}</td><td className="px-4 py-3 text-xs">{dateFr(u.last_login_at, true)}</td>
            <td className="px-4 py-3">{u.orders}</td><td className="px-4 py-3">{money(num(u.spent), s.store.currency)}</td>
            <td className="px-4 py-3"><div className="flex gap-1">{u.role === 'admin' && <Badge tone="info">Admin</Badge>}{u.is_active ? <Badge tone="ok">Actif</Badge> : <Badge tone="bad">Désactivé</Badge>}</div></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
