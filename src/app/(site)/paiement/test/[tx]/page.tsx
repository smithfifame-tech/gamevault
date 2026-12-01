import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FlaskConical, Lock } from 'lucide-react';
import { db, num } from '@/lib/db';
import { safeEqual } from '@/lib/security';
import { getPaymentMode } from '@/lib/mode';
import { money } from '@/lib/format';
import { TestGatewayActions } from './TestGatewayActions';

export const metadata: Metadata = { title: 'Passerelle de test', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Page de paiement SIMULÉE (mode test uniquement) : imite la page hébergée du prestataire. */
export default async function TestGateway({ params, searchParams }: { params: Promise<{ tx: string }>; searchParams: Promise<{ t?: string }> }) {
  const { tx } = await params;
  const { t = '' } = await searchParams;
  if ((await getPaymentMode()) !== 'test') notFound();
  const [row] = await db()<{ public_id: string; amount: string; currency: string; status: string; order_number: string; access_token: string; email: string }[]>`
    select t.public_id, t.amount, t.currency, t.status, o.order_number, o.access_token, o.email
    from payment_transactions t join orders o on o.id = t.order_id where t.public_id = ${tx} and t.provider = 'test'`;
  if (!row || !safeEqual(row.access_token, t)) notFound();
  return (
    <div className="container-x pb-10 pt-28 lg:pt-36">
      <div className="mx-auto max-w-md overflow-hidden rounded-3xl border border-white/10 bg-white text-ink shadow-card">
        <div className="flex items-center justify-between bg-[#0f172a] px-6 py-4 text-white">
          <span className="font-display text-lg font-bold tracking-wide">SaaSPay <span className="text-xs font-normal text-white/60">simulation</span></span>
          <Lock className="h-4 w-4 text-white/60" />
        </div>
        <div className="space-y-5 p-6">
          <p className="flex items-start gap-2 rounded-xl bg-amber-100 p-3 text-xs text-amber-900"><FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />Passerelle de TEST : aucun débit réel. Choisissez l&apos;issue du paiement pour tester tout le parcours (webhook signé, vérification du montant, livraison automatique).</p>
          <div className="text-center">
            <p className="text-sm text-slate-500">Montant à payer</p>
            <p className="font-display text-4xl font-bold">{money(num(row.amount), row.currency)}</p>
            <p className="mt-1 text-xs text-slate-500">Commande {row.order_number} · {row.email}</p>
          </div>
          {row.status === 'succeeded' ? <p className="text-center text-sm text-emerald-700">Cette transaction est déjà payée.</p> : <TestGatewayActions tx={row.public_id} token={t} order={row.order_number} />}
        </div>
      </div>
    </div>
  );
}
