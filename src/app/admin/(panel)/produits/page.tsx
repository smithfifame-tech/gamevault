/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { db, num } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { money } from '@/lib/format';
import { AdminTitle, Table, Badge } from '@/components/admin/ui';

export default async function AdminProducts() {
  const s = await getSettings();
  const rows = await db()<{ id: number; slug: string; title: string; cover_url: string; product_type: string; price: string; sale_price: string | null; is_active: boolean; is_featured: boolean; is_demo: boolean; sales_count: number; real: number; test: number; files: number; platforms: string[] }[]>`
    select p.id, p.slug, p.title, p.cover_url, p.product_type, p.price, p.sale_price, p.is_active, p.is_featured, p.is_demo, p.sales_count, p.platforms,
      (select count(*)::int from license_keys k where k.product_id = p.id and k.status = 'available' and not k.is_test) as real,
      (select count(*)::int from license_keys k where k.product_id = p.id and k.status = 'available' and k.is_test) as test,
      (select count(*)::int from digital_files f where f.product_id = p.id and f.is_active) as files
    from products p order by p.sort, p.title`;
  return (
    <>
      <AdminTitle title="Produits" sub={`${rows.length} produit(s) — stock = clés disponibles (réelles / test).`}>
        <Link href="/admin/produits/nouveau" className="btn-primary btn-sm"><Plus className="h-4 w-4" />Ajouter un jeu</Link>
      </AdminTitle>
      <Table head={['Jeu', 'Type', 'Prix', 'Stock réel', 'Stock test', 'Ventes', 'Statut']} empty={!rows.length}>
        {rows.map((p) => (
          <tr key={p.id} className="hover:bg-white/[0.02]">
            <td className="px-4 py-3"><Link href={`/admin/produits/${p.id}`} className="flex items-center gap-3 hover:text-accent">{p.cover_url && <img src={p.cover_url} alt="" className="h-12 w-9 rounded object-cover" />}<span><span className="font-semibold">{p.title}</span><span className="block text-[11px] text-muted">{p.platforms.join(' · ')}</span></span></Link></td>
            <td className="px-4 py-3 text-xs">{p.product_type === 'key' ? 'Clé' : `Fichier (${p.files})`}</td>
            <td className="px-4 py-3">{money(num(p.sale_price ?? p.price), s.store.currency)}{p.sale_price && <s className="ml-1 text-xs text-muted">{money(num(p.price), s.store.currency)}</s>}</td>
            <td className="px-4 py-3">{p.product_type === 'key' ? <Badge tone={p.real ? 'ok' : 'bad'}>{p.real}</Badge> : '—'}</td>
            <td className="px-4 py-3 text-muted">{p.product_type === 'key' ? p.test : '—'}</td>
            <td className="px-4 py-3">{p.sales_count}</td>
            <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{p.is_active ? <Badge tone="ok">Actif</Badge> : <Badge tone="bad">Inactif</Badge>}{p.is_featured && <Badge tone="info">À la une</Badge>}{p.is_demo && <Badge tone="warn">Démo</Badge>}</div></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
