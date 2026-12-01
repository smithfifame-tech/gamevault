import 'server-only';
import { db, num } from '@/lib/db';
import { HttpError } from '@/lib/security';
import { recordWebhookEvent, settleTransaction, testWebhookSecret, verifySignature } from '@/lib/payments';
import { toCents } from '@/lib/format';

/** Traitement d'un webhook de la passerelle de TEST : signature obligatoire, rejouable sans effet. */
export async function processTestWebhook(raw: string, signature: string | null, timestamp: string | null) {
  if (!verifySignature(testWebhookSecret(), raw, signature, timestamp)) throw new HttpError(401, 'Signature invalide.');
  const ev = JSON.parse(raw) as { id: string; event: string; data: { reference: string; amount: string; currency: string } };
  const fresh = await recordWebhookEvent('test', ev.id, ev);
  if (!fresh) return { outcome: 'duplicate' };
  const [tx] = await db()<{ public_id: string }[]>`select public_id from payment_transactions where public_id = ${ev.data.reference} and provider = 'test'`;
  if (!tx) throw new HttpError(404, 'Référence inconnue.');
  const status = ev.event === 'transaction.success' ? 'succeeded' : ev.event === 'transaction.pending' ? 'pending' : 'failed';
  const r = await settleTransaction(tx.public_id, {
    status, amountCents: toCents(num(ev.data.amount)), currency: ev.data.currency, isTest: true, raw: ev,
    reason: ev.event === 'transaction.cancelled' ? 'Paiement annulé par le client' : ev.event === 'transaction.failed' ? 'Paiement refusé (simulation)' : undefined,
  });
  await db()`update webhook_events set processed_at = now() where provider = 'test' and event_id = ${ev.id}`;
  return r;
}
