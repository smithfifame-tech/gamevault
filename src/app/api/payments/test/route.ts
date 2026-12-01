import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, HttpError, readJson, safeEqual } from '@/lib/security';
import { signTestEvent } from '@/lib/payments';
import { getPaymentMode } from '@/lib/mode';
import { processTestWebhook } from '@/app/api/webhooks/test/handler';

/**
 * Passerelle de TEST : simule la décision du prestataire puis émet un webhook SIGNÉ,
 * traité exactement comme un vrai (vérification de signature, du montant, de la devise et de la référence).
 */
export const POST = apiRoute(async (req) => {
  if ((await getPaymentMode()) !== 'test') throw new HttpError(403, 'Le mode test est désactivé.');
  const d = z.object({ tx: z.string().max(40), t: z.string().max(100), outcome: z.enum(['success', 'failed', 'pending', 'cancelled']) }).parse(await readJson(req));
  const [row] = await db()<{ public_id: string; amount: string; currency: string; access_token: string; provider: string }[]>`
    select t.public_id, t.amount, t.currency, o.access_token, t.provider from payment_transactions t join orders o on o.id = t.order_id
    where t.public_id = ${d.tx}`;
  if (!row || row.provider !== 'test' || !safeEqual(row.access_token, d.t)) throw new HttpError(404, 'Transaction introuvable.');
  const event = {
    id: `evt_${d.tx}_${d.outcome}`,
    event: { success: 'transaction.success', failed: 'transaction.failed', pending: 'transaction.pending', cancelled: 'transaction.cancelled' }[d.outcome],
    data: { reference: row.public_id, amount: row.amount, currency: row.currency },
  };
  const body = JSON.stringify(event);
  const { ts, signature } = signTestEvent(body);
  const r = await processTestWebhook(body, signature, ts);
  return NextResponse.json({ ok: true, outcome: r.outcome });
});
