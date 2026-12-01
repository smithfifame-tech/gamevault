/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { KeyRound, Download, Clock, AlertTriangle } from 'lucide-react';
import type { FullOrder } from '@/lib/orders';
import { getDeliveredKeys, getItemFiles } from '@/lib/delivery';
import { getPlatforms, platformName } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { money, DELIVERY_STATUS } from '@/lib/format';
import { KeyReveal, DownloadButton } from './DeliveryClient';

/** Produits d'une commande : clés délivrées (déchiffrées côté serveur pour le seul acheteur) et téléchargements. */
export async function OrderDelivery({ order, token }: { order: FullOrder; token?: string }) {
  const paid = order.payment_status === 'paid';
  const [keys, files, platforms, s] = await Promise.all([
    paid ? getDeliveredKeys(order.id) : Promise.resolve({} as Awaited<ReturnType<typeof getDeliveredKeys>>),
    paid ? getItemFiles(order.items.filter((i) => i.product_type === 'download' && i.product_id).map((i) => i.product_id!)) : Promise.resolve([]),
    getPlatforms(), getSettings(),
  ]);
  return (
    <ul className="space-y-4">
      {order.items.map((it) => {
        const st = DELIVERY_STATUS[it.delivery_status] ?? DELIVERY_STATUS.pending;
        const itemKeys = keys[it.id] ?? [];
        const itemFiles = files.filter((f) => f.product_id === it.product_id);
        const maxDl = s.delivery.max_downloads * it.quantity;
        return (
          <li key={it.id} className="card overflow-hidden">
            <div className="flex items-center gap-4 border-b border-white/[0.06] p-4">
              {it.cover_url && <img src={it.cover_url} alt="" className="h-16 w-12 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                {it.slug ? <Link href={`/jeux/${it.slug}`} className="font-display font-semibold uppercase hover:text-accent">{it.title}</Link> : <p className="font-display font-semibold uppercase">{it.title}</p>}
                <p className="text-xs text-muted">{it.product_type === 'key' ? `Clé ${platformName(platforms, it.platform)}` : 'Fichier téléchargeable'} · Qté {it.quantity} · {money(it.line_total, order.currency)}</p>
              </div>
              <span className={`chip tone-${paid ? st.tone : 'warn'}`}>{paid ? st.label : 'En attente du paiement'}</span>
            </div>
            <div className="space-y-3 p-4">
              {!paid && <p className="flex items-center gap-2 text-sm text-muted"><Clock className="h-4 w-4" />Votre produit sera livré automatiquement dès la confirmation du paiement.</p>}
              {paid && it.product_type === 'key' && (
                <>
                  {itemKeys.map((k) => <KeyReveal key={k.id} value={k.key} />)}
                  {itemKeys.length > 0 && <p className="flex items-center gap-1.5 text-xs text-muted"><KeyRound className="h-3.5 w-3.5" />À activer sur : {platforms.find((p) => p.slug === it.platform)?.activation || platformName(platforms, it.platform)}.</p>}
                  {it.delivery_status === 'awaiting_stock' && <p className="flex items-start gap-2 rounded-xl bg-amber-400/10 p-3 text-sm text-amber-200"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{it.quantity - it.delivered_qty} clé(s) en attente de réapprovisionnement : elles seront livrées automatiquement et vous serez prévenu par e-mail. Vous pouvez aussi demander un remboursement au support.</p>}
                </>
              )}
              {paid && it.product_type === 'download' && it.delivery_status === 'delivered' && (
                <>
                  {itemFiles.map((f) => <DownloadButton key={f.id} order={order.order_number} token={token} itemId={it.id} fileId={f.id} filename={f.filename} size={Number(f.size)} />)}
                  {!itemFiles.length && <p className="text-sm text-amber-200">Fichier momentanément indisponible : contactez le support.</p>}
                  <p className="flex items-center gap-1.5 text-xs text-muted"><Download className="h-3.5 w-3.5" />Lien sécurisé à usage unique, valable {s.delivery.link_ttl_minutes} min · {it.downloads_used}/{maxDl} téléchargements utilisés.</p>
                </>
              )}
              {it.delivery_status === 'revoked' && <p className="text-sm text-red-300">Accès révoqué (commande remboursée).</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
