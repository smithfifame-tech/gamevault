import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, Clock, XCircle, PackageCheck, AlertTriangle, FlaskConical } from 'lucide-react';
import { canViewOrder, getFullOrder } from '@/lib/orders';
import { getCurrentUser } from '@/lib/auth';
import { refreshOrderPayment } from '@/lib/payments';
import { OrderDelivery } from '@/components/site/OrderDelivery';
import { PendingWatcher, RetryPayment } from '@/components/site/DeliveryClient';
import { money, dateFr } from '@/lib/format';

export const metadata: Metadata = { title: 'Confirmation de commande', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function ReturnPage({ searchParams }: { searchParams: Promise<{ order?: string; t?: string; cancelled?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser().catch(() => null);
  let order = await getFullOrder({ number: String(sp.order ?? '') });
  if (!order || !canViewOrder(order, user, sp.t)) notFound();
  // Retour du client : on interroge SaaSPay sans attendre le webhook (la page de retour seule ne valide JAMAIS un paiement)
  if (order.payment_status === 'pending' && !order.is_test) {
    await refreshOrderPayment(order.id);
    order = (await getFullOrder({ id: order.id }))!;
  }
  const token = sp.t && canViewOrder(order, null, sp.t) ? sp.t : undefined;
  const ps = order.payment_status;
  const banner = ps === 'paid'
    ? order.status === 'delivered'
      ? { Icon: PackageCheck, tone: 'ok', title: 'Paiement réussi — produit livré', text: 'Vos clés et téléchargements sont disponibles ci-dessous et dans votre espace client. Un e-mail de confirmation vient de vous être envoyé.' }
      : { Icon: AlertTriangle, tone: 'warn', title: 'Paiement réussi — livraison partielle', text: 'Une partie de votre commande attend un réapprovisionnement : elle sera livrée automatiquement.' }
    : ps === 'pending'
      ? { Icon: Clock, tone: 'warn', title: 'Paiement en attente', text: 'Nous attendons la confirmation de l\'opérateur. Cette page se met à jour toute seule : vous pouvez aussi la fermer, vous recevrez un e-mail.' }
      : ps === 'failed' || order.status === 'failed'
        ? { Icon: XCircle, tone: 'bad', title: 'Paiement échoué', text: 'Le paiement n\'a pas abouti et rien n\'a été livré. Vous pouvez réessayer.' }
        : { Icon: Clock, tone: 'warn', title: 'Commande en attente de paiement', text: 'Finalisez le paiement pour recevoir vos produits.' };
  const toneCls = { ok: 'border-emerald-400/30 bg-emerald-400/[0.07] text-emerald-300', warn: 'border-amber-400/30 bg-amber-400/[0.07] text-amber-300', bad: 'border-red-400/30 bg-red-400/[0.07] text-red-300' }[banner.tone as 'ok' | 'warn' | 'bad'];

  return (
    <div className="container-x pb-10 pt-28 lg:pt-36">
      <div className="mx-auto max-w-3xl">
        <div className={`animate-rise rounded-3xl border p-6 sm:p-8 ${toneCls}`}>
          <banner.Icon className="h-10 w-10" />
          <h1 className="mt-4 font-display text-2xl font-bold uppercase text-white sm:text-3xl">{banner.title}</h1>
          <p className="mt-2 text-white/75">{banner.text}</p>
          {sp.cancelled && ps !== 'paid' && <p className="mt-2 text-sm text-white/60">Vous avez quitté la page de paiement.</p>}
          {ps === 'pending' && <div className="mt-4"><PendingWatcher order={order.order_number} token={token} /></div>}
          {((ps !== 'paid' && ps !== 'pending') || (ps === 'pending' && order.is_test)) && !['cancelled', 'refunded'].includes(order.status) && token && <div className="mt-5"><RetryPayment order={order.order_number} token={token} /></div>}
          {ps !== 'paid' && ps !== 'pending' && !token && user && <p className="mt-4 text-sm"><Link className="underline" href={`/compte/commandes/${order.order_number}`}>Reprendre le paiement depuis mon espace</Link></p>}
        </div>
        {order.is_test && <p className="mt-4 flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs text-amber-200"><FlaskConical className="h-4 w-4" />Commande de test : paiement simulé, clés fictives sans valeur.</p>}
        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <div><p className="eyebrow">Commande</p><p className="font-display text-2xl font-bold">{order.order_number}</p><p className="text-sm text-muted">{dateFr(order.created_at, true)} · {order.email}</p></div>
          <p className="font-display text-2xl font-bold">{money(order.total, order.currency)}</p>
        </div>
        <div className="mt-6"><OrderDelivery order={order} token={token} /></div>
        <div className="mt-8 flex flex-wrap gap-3">
          {user ? <Link href="/compte/produits" className="btn-ghost">Mes produits numériques</Link> : <Link href="/inscription" className="btn-ghost">Créer un compte</Link>}
          <Link href="/boutique" className="btn-ghost">Continuer mes achats</Link>
          <Link href="/support" className="btn-ghost">Besoin d&apos;aide ?</Link>
        </div>
        {ps === 'paid' && <p className="mt-6 flex items-center gap-2 text-xs text-muted"><CheckCircle2 className="h-4 w-4 text-emerald-400" />Gardez cette page privée : elle donne accès à vos clés.</p>}
      </div>
    </div>
  );
}
