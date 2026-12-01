import { db, num } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { dateFr } from '@/lib/format';
import { AdminTitle, Table, Badge } from '@/components/admin/ui';
import { CouponForm } from '@/components/admin/CouponForm';
import { ActionButton } from '@/components/admin/ActionButton';

export default async function AdminCoupons() {
  const s = await getSettings();
  const rows = await db()<{ id: number; code: string; kind: string; value: string; min_total: string; max_uses: number | null; uses: number; starts_at: string | null; ends_at: string | null; is_active: boolean }[]>`select * from coupons order by created_at desc`;
  return (
    <>
      <AdminTitle title="Codes promo" sub="Les promotions par produit (prix barré) se règlent dans la fiche du produit." />
      <CouponForm currency={s.store.currency} />
      <div className="mt-6">
        <Table head={['Code', 'Réduction', 'Minimum', 'Utilisations', 'Validité', 'Statut', '']} empty={!rows.length}>
          {rows.map((c) => (
            <tr key={c.id}>
              <td className="px-4 py-3 font-mono font-semibold">{c.code}</td>
              <td className="px-4 py-3">{c.kind === 'percent' ? `${num(c.value)} %` : `${num(c.value)} ${s.store.currency}`}</td>
              <td className="px-4 py-3">{num(c.min_total)}</td><td className="px-4 py-3">{c.uses}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
              <td className="px-4 py-3 text-xs">{c.starts_at ? dateFr(c.starts_at) : '—'} → {c.ends_at ? dateFr(c.ends_at) : '∞'}</td>
              <td className="px-4 py-3"><Badge tone={c.is_active ? 'ok' : 'bad'}>{c.is_active ? 'Actif' : 'Inactif'}</Badge></td>
              <td className="px-4 py-3"><div className="flex gap-2"><ActionButton path={`/api/admin/coupons/${c.id}`} method="PATCH" body={{ is_active: !c.is_active }} label={c.is_active ? 'Désactiver' : 'Activer'} /><ActionButton path={`/api/admin/coupons/${c.id}`} method="DELETE" label="Supprimer" variant="danger" confirm="Supprimer ce code ?" /></div></td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}
