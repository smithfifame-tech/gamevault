import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { db } from '@/lib/db';
import { getCategories, getPlatforms, platformName } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { getPaymentMode } from '@/lib/mode';
import { dateFr } from '@/lib/format';
import { ProductForm } from '@/components/admin/ProductForm';
import { KeysManager, FileUpload } from '@/components/admin/KeysManager';
import { ActionButton } from '@/components/admin/ActionButton';
import { AdminTitle, Table, Badge } from '@/components/admin/ui';
import { toFormValue } from '../form-utils';

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [[p], platforms, categories, s, mode] = await Promise.all([
    db()<Record<string, unknown>[]>`select * from products where id = ${id}`, getPlatforms(), getCategories(), getSettings(), getPaymentMode(),
  ]);
  if (!p) notFound();
  const [images, stock, keys, files] = await Promise.all([
    db()<{ url: string }[]>`select url from product_images where product_id = ${id} order by sort, id`,
    db()<{ platform: string; is_test: boolean; status: string; n: number }[]>`select platform, is_test, status, count(*)::int n from license_keys where product_id = ${id} group by 1,2,3`,
    db()<{ id: number; platform: string; key_hint: string; is_test: boolean; status: string; created_at: string; delivered_at: string | null; order_id: number | null; order_number: string | null }[]>`
      select k.id, k.platform, k.key_hint, k.is_test, k.status, k.created_at, k.delivered_at, o.id as order_id, o.order_number
      from license_keys k left join order_items oi on oi.id = k.order_item_id left join orders o on o.id = oi.order_id
      where k.product_id = ${id} order by k.id desc limit 60`,
    db()<{ id: number; filename: string; size: number; sha256: string; is_active: boolean; created_at: string }[]>`
      select id, filename, size, sha256, is_active, created_at from digital_files where product_id = ${id} order by id`,
  ]);
  const plats = (p.platforms as string[]).map((x) => ({ slug: x, name: platformName(platforms, x) }));
  const count = (pf: string, test: boolean, status: string) => stock.find((x) => x.platform === pf && x.is_test === test && x.status === status)?.n ?? 0;
  return (
    <>
      <AdminTitle title={String(p.title)} sub={`Produit #${id}`}>
        <Link href={`/jeux/${p.slug}`} target="_blank" className="btn-ghost btn-sm"><ExternalLink className="h-4 w-4" />Voir la fiche</Link>
        <ActionButton path={`/api/admin/products/${id}`} method="DELETE" label="Supprimer" variant="danger" confirm="Supprimer ce produit ? (S'il a déjà été vendu, il sera seulement désactivé.)" onDone="/admin/produits" />
      </AdminTitle>
      <div className="grid gap-8 2xl:grid-cols-[1fr_520px]">
        <ProductForm id={id} initial={toFormValue(p, images.map((i) => i.url))} platforms={platforms} categories={categories} currency={s.store.currency} />
        <div className="space-y-6">
          {p.product_type === 'key' ? (
            <section id="cles" className="card scroll-mt-6 space-y-5 p-6">
              <h2 className="font-display font-semibold uppercase">Stock de licences</h2>
              <Table head={['Plateforme', 'Dispo (réel)', 'Livrées', 'Dispo (test)']}>
                {plats.map((x) => <tr key={x.slug}><td className="px-4 py-2">{x.name}</td><td className="px-4 py-2"><Badge tone={count(x.slug, false, 'available') ? 'ok' : 'bad'}>{count(x.slug, false, 'available')}</Badge></td><td className="px-4 py-2">{count(x.slug, false, 'delivered')}</td><td className="px-4 py-2 text-muted">{count(x.slug, true, 'available')}</td></tr>)}
              </Table>
              <KeysManager productId={id} platforms={plats} defaultTest={false} />
              <p className="text-xs text-muted">Mode actuel : {mode === 'test' ? 'TEST — seules les clés de test sont délivrées.' : 'RÉEL — seules les clés réelles sont délivrées.'}</p>
              <details>
                <summary className="cursor-pointer text-sm font-semibold">Dernières clés ({keys.length})</summary>
                <ul className="mt-3 max-h-96 divide-y divide-white/[0.05] overflow-y-auto text-xs">
                  {keys.map((k) => (
                    <li key={k.id} className="flex flex-wrap items-center gap-2 py-2">
                      <span className="font-mono">{k.key_hint}</span><span className="text-muted">{k.platform}</span>{k.is_test && <Badge tone="warn">test</Badge>}
                      <Badge tone={k.status === 'available' ? 'ok' : k.status === 'delivered' ? 'info' : 'bad'}>{k.status === 'available' ? 'disponible' : k.status === 'delivered' ? 'livrée' : 'révoquée'}</Badge>
                      {k.order_id && <Link href={`/admin/commandes/${k.order_id}`} className="font-mono text-accent">{k.order_number}</Link>}
                      <span className="ml-auto text-muted">{dateFr(k.delivered_at ?? k.created_at)}</span>
                      {k.status === 'available' && <ActionButton path={`/api/admin/keys/${k.id}`} method="DELETE" label="Retirer" confirm="Retirer cette clé du stock ?" />}
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          ) : (
            <section className="card space-y-5 p-6">
              <h2 className="font-display font-semibold uppercase">Fichiers numériques autorisés</h2>
              {!p.rights_confirmed && <p className="rounded-xl bg-amber-400/10 p-3 text-sm text-amber-200">Droits de distribution non confirmés : les téléchargements sont bloqués.</p>}
              <ul className="space-y-2">
                {files.map((f) => (
                  <li key={f.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 p-3 text-sm">
                    <span className="font-semibold">{f.filename}</span><span className="text-xs text-muted">{(Number(f.size) / 1024).toFixed(1)} Ko · sha256 {f.sha256.slice(0, 10)}…</span>
                    <Badge tone={f.is_active ? 'ok' : 'bad'}>{f.is_active ? 'actif' : 'désactivé'}</Badge>
                    <span className="ml-auto flex gap-2">
                      <ActionButton path={`/api/admin/files/${f.id}`} method="PATCH" body={{ is_active: !f.is_active }} label={f.is_active ? 'Désactiver' : 'Activer'} />
                      <ActionButton path={`/api/admin/files/${f.id}`} method="DELETE" label="Supprimer" variant="danger" confirm="Supprimer définitivement ce fichier ?" />
                    </span>
                  </li>
                ))}
                {!files.length && <li className="text-sm text-muted">Aucun fichier.</li>}
              </ul>
              <FileUpload productId={id} />
              <p className="text-xs text-muted">Les fichiers sont stockés en base et servis uniquement via des liens temporaires à usage unique ; leur emplacement n&apos;est jamais exposé.</p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
