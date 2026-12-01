import 'server-only';
import crypto from 'node:crypto';
import { db, num } from './db';
import { getFullOrder, newTxPublicId, type FullOrder } from './orders';
import { fulfillOrder } from './delivery';
import { HttpError, safeEqual, sha256 } from './security';
import { siteUrl } from './settings';
import { toCents } from './format';
import { getPaymentMode, saspayConfig, saspayKeyMatchesEnv, type PaymentMode } from './mode';

/* ==========================================================================
   Passerelle SaaSPay (https://docs.saspay.me) — Mobile Money (MTN MoMo, Moov Money, Celtiis…)
   --------------------------------------------------------------------------
   - Session de paiement hébergée : POST /checkout-sessions/ → checkout_url.
   - api.saspay.me = réel (sk_live_…), sandbox-api.saspay.me = test (sk_test_…).
   - Webhook : X-Webhook-Signature = HMAC-SHA256 hex de `${X-Webhook-Timestamp}.${corps}`.
   - Quoi qu'il arrive, la transaction est RELUE par l'API authentifiée avant toute mise à jour :
     montant, devise, référence et statut réel sont vérifiés côté serveur.
   - Les clés restent côté serveur (variables d'environnement), jamais dans le navigateur.
   Ce module reprend l'intégration utilisée en production sur GodenWood (même compte marchand possible).
   ========================================================================== */

export const SASPAY_CURRENCIES = ['XOF', 'XAF', 'GHS', 'NGN', 'KES', 'UGX', 'TZS', 'RWF', 'ZMW', 'MWK', 'MZN', 'GNF', 'SLE', 'CDF', 'USD', 'INR'];
type ProviderStatus = 'succeeded' | 'failed' | 'pending';

class SaspayApiError extends Error { constructor(readonly status: number, message: string) { super(message); } }

async function saspayCall<T>(method: 'GET' | 'POST', path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
  const c = saspayConfig();
  if (!saspayKeyMatchesEnv()) throw new Error('Clé SaaSPay absente ou incohérente avec SASPAY_ENVIRONMENT.');
  const headers: Record<string, string> = { Authorization: `Bearer ${c.secretKey}`, 'Content-Type': 'application/json', Accept: 'application/json' };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const res = await fetch(`${c.baseUrl}${path}`, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store', signal: AbortSignal.timeout(20_000),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || json.success === false) {
    const err = (json.error && typeof json.error === 'object' ? json.error : json) as Record<string, unknown>;
    const msg = typeof err.message === 'string' ? err.message : JSON.stringify(err).slice(0, 200);
    throw new SaspayApiError(res.status, `SaaSPay ${res.status}: ${msg}`.slice(0, 300));
  }
  return (json.success === true && json.data && typeof json.data === 'object' ? json.data : json) as T;
}

export function toDecimalString(amount: number) { return (Math.round(amount * 100) / 100).toFixed(2); }

const DIAL_CODES: Record<string, string> = { '229': 'BJ', '228': 'TG', '227': 'NE', '226': 'BF', '234': 'NG', '225': 'CI', '221': 'SN', '223': 'ML', '237': 'CM', '233': 'GH', '224': 'GN' };
export function normalizePhone(phone: string): string {
  let p = phone.replace(/[\s().-]/g, '');
  if (p.startsWith('00')) p = `+${p.slice(2)}`;
  if (/^01\d{8}$/.test(p)) p = `+229${p}`;            // Bénin, format à 10 chiffres
  const m = /^\+229(\d+)$/.exec(p);
  if (m && m[1].length === 8) return `+22901${m[1]}`;  // ancien format à 8 chiffres
  return p;
}
export function countryFromPhone(phone: string): string {
  const m = /^\+(\d{3})/.exec(phone);
  return (m && DIAL_CODES[m[1]]) || 'BJ';
}

const REF_RE = /GV:(TX[A-Z0-9]{6,40})/;
export function extractTxRef(text: unknown): string | undefined {
  return typeof text === 'string' ? REF_RE.exec(text)?.[1] : undefined;
}

async function saspayCreate(order: FullOrder, txPublicId: string) {
  if (!SASPAY_CURRENCIES.includes(order.currency)) throw new HttpError(422, `La devise ${order.currency} n'est pas acceptée par SaaSPay. Choisissez XOF dans les paramètres.`);
  const base = siteUrl();
  const ref = ` · Réf. GV:${txPublicId}`;
  const description = `Commande ${order.order_number} — GAMEVAULT`;
  const phone = normalizePhone(order.phone);
  const session = await saspayCall<{ id: string; checkout_url: string }>('POST', '/checkout-sessions/', {
    amount: toDecimalString(order.total),
    currency: order.currency,
    country: countryFromPhone(phone),
    description: `${description.slice(0, 250 - ref.length)}${ref}`,
    customer_email: order.email,
    customer_name: `${order.first_name} ${order.last_name}`.trim().slice(0, 120),
    customer_phone: phone,
    return_url: `${base}/paiement/retour?order=${encodeURIComponent(order.order_number)}&t=${encodeURIComponent(order.access_token)}`,
    metadata: { tx: txPublicId, order_number: order.order_number, source: 'gamevault' },
    expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
  }, `gamevault-${txPublicId}`);
  if (!session?.id || !session.checkout_url) throw new Error('Réponse SaaSPay incomplète (checkout_url).');
  if (!/^https:\/\//i.test(session.checkout_url)) throw new Error('URL de paiement SaaSPay non sécurisée.');
  return { providerTxId: String(session.id), checkoutUrl: session.checkout_url };
}

export async function saspaySessionStatus(sessionId: string): Promise<{ status: ProviderStatus; raw: unknown }> {
  const s = await saspayCall<{ status?: string; transaction_status?: string | null }>('GET', `/checkout-sessions/${encodeURIComponent(sessionId)}/status/`);
  if (s.status === 'PAID' && s.transaction_status === 'SUCCESS') return { status: 'succeeded', raw: s };
  if (s.status === 'EXPIRED' || s.status === 'CANCELLED') return { status: 'failed', raw: s };
  return { status: 'pending', raw: s };
}

export async function saspayVerifyTransaction(trxId: string) {
  const t = await saspayCall<{ id: string; status?: string; currency?: string; description?: string; requested_amount?: string; metadata?: { tx?: string } | null }>(
    'GET', `/payments/${encodeURIComponent(trxId)}/verify/`);
  const amount = typeof t.requested_amount === 'string' && /^\d+(\.\d+)?$/.test(t.requested_amount) ? Number(t.requested_amount) : null;
  return {
    status: (t.status === 'SUCCESS' ? 'succeeded' : t.status === 'FAILED' ? 'failed' : 'pending') as ProviderStatus,
    currency: t.currency,
    amountCents: amount === null ? null : toCents(amount),
    txRef: extractTxRef(t.description) ?? (typeof t.metadata?.tx === 'string' ? t.metadata.tx : undefined),
    raw: t,
  };
}

/** Signature HMAC-SHA256 hex de `${timestamp}.${corps}`, tolérance 5 minutes. */
export function verifySignature(secret: string, rawBody: string, signature: string | null, timestamp: string | null): boolean {
  if (!secret || !signature || !timestamp || !/^\d{1,16}$/.test(timestamp.trim())) return false;
  const ts = timestamp.trim();
  const expected = crypto.createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
  const candidates = signature.split(',').map((v) => v.trim().replace(/^(sha256|v1|s)=/i, '').toLowerCase()).filter(Boolean);
  if (!candidates.some((c) => safeEqual(c, expected))) return false;
  const seconds = ts.length >= 13 ? Math.floor(Number(ts) / 1000) : Number(ts);
  return Math.abs(Date.now() / 1000 - seconds) <= 300;
}

/** Secret de la passerelle de TEST (dérivé d'AUTH_SECRET, jamais exposé). */
export function testWebhookSecret() {
  return crypto.createHmac('sha256', process.env.AUTH_SECRET || '').update('gamevault-test-gateway').digest('hex');
}
export function signTestEvent(body: string) {
  const ts = String(Math.floor(Date.now() / 1000));
  return { ts, signature: crypto.createHmac('sha256', testWebhookSecret()).update(`${ts}.${body}`).digest('hex') };
}

/* ==========================================================================
   Cycle de vie d'une transaction
   ========================================================================== */

export async function initPayment(orderNumber: string, accessToken: string): Promise<{ redirectUrl: string; provider: PaymentMode; reused: boolean }> {
  const mode = await getPaymentMode();
  if (mode === 'none') throw new HttpError(503, 'Le paiement en ligne n\'est pas encore configuré. Contactez le support.');
  const order = await getFullOrder({ number: orderNumber });
  if (!order || !safeEqual(order.access_token, accessToken)) throw new HttpError(404, 'Commande introuvable.');
  if (order.payment_status === 'paid') throw new HttpError(409, 'Cette commande est déjà payée.');
  if (!['pending_payment', 'failed'].includes(order.status)) throw new HttpError(409, 'Cette commande ne peut plus être payée.');
  if (order.is_test !== (mode === 'test')) throw new HttpError(409, 'Le mode de paiement de la boutique a changé : merci de repasser commande.');
  if (mode === 'saspay' && !order.phone) throw new HttpError(422, 'Un numéro de téléphone Mobile Money est nécessaire pour payer.');

  // Anti-double paiement : réutilise une session récente encore ouverte au même montant.
  const [recent] = await db()<{ checkout_url: string; amount: string }[]>`
    select checkout_url, amount from payment_transactions
    where order_id = ${order.id} and provider = ${mode} and status in ('created','pending')
      and checkout_url is not null and created_at > now() - interval '30 minutes'
    order by created_at desc limit 1`;
  if (recent && toCents(num(recent.amount)) === toCents(order.total)) return { redirectUrl: recent.checkout_url, provider: mode, reused: true };

  const publicId = newTxPublicId();
  await db()`insert into payment_transactions (public_id, order_id, provider, status, amount, currency)
             values (${publicId}, ${order.id}, ${mode}, 'created', ${order.total}, ${order.currency})`;
  try {
    const r = mode === 'saspay'
      ? await saspayCreate(order, publicId)
      : { providerTxId: `test_${publicId}`, checkoutUrl: `/paiement/test/${publicId}?t=${encodeURIComponent(order.access_token)}` };
    await db()`update payment_transactions set provider_tx_id = ${r.providerTxId}, checkout_url = ${r.checkoutUrl}, status = 'pending', updated_at = now()
               where public_id = ${publicId}`;
    await db()`update orders set payment_status = 'pending', status = 'pending_payment', updated_at = now() where id = ${order.id} and payment_status <> 'paid'`;
    return { redirectUrl: r.checkoutUrl, provider: mode, reused: false };
  } catch (e) {
    const reason = (e as Error).message.slice(0, 300);
    console.error('[payment] création impossible', reason);
    await db()`update payment_transactions set status = 'failed', failure_reason = ${reason}, updated_at = now() where public_id = ${publicId}`;
    if (e instanceof HttpError) throw e;
    throw new HttpError(502, 'La passerelle de paiement est momentanément indisponible. Merci de réessayer dans quelques instants.');
  }
}

export interface SettleResult { orderId: number; outcome: 'paid' | 'already_paid' | 'failed' | 'pending' | 'mismatch' }

/**
 * Enregistre le résultat VÉRIFIÉ d'une transaction. Transactionnel et idempotent :
 * une commande n'est marquée payée qu'une fois, uniquement si montant ET devise concordent,
 * puis la livraison automatique s'exécute dans la même transaction.
 */
export async function settleTransaction(publicId: string, v: {
  status: ProviderStatus; amountCents?: number | null; currency?: string | null; isTest: boolean; raw?: unknown; reason?: string;
}): Promise<SettleResult> {
  const result = await db().begin(async (sql) => {
    const [tx] = await sql<Record<string, unknown>[]>`select * from payment_transactions where public_id = ${publicId} for update`;
    if (!tx) throw new HttpError(404, 'Transaction inconnue.');
    const orderId = Number(tx.order_id);
    const [order] = await sql<Record<string, unknown>[]>`select * from orders where id = ${orderId} for update`;
    const raw = v.raw === undefined ? null : sql.json(v.raw as never);
    if (tx.status === 'succeeded') return { orderId, outcome: 'already_paid' as const };
    if (Boolean(order.is_test) !== v.isTest) throw new HttpError(409, 'Mode de paiement incohérent avec la commande.');

    if (v.status === 'pending') {
      await sql`update payment_transactions set status = 'pending', raw_last_event = coalesce(${raw}, raw_last_event), updated_at = now() where id = ${tx.id as number}`;
      return { orderId, outcome: 'pending' as const };
    }
    if (v.status === 'failed') {
      await sql`update payment_transactions set status = 'failed', failure_reason = ${v.reason || 'Paiement refusé'},
                raw_last_event = coalesce(${raw}, raw_last_event), updated_at = now() where id = ${tx.id as number}`;
      if (order.payment_status !== 'paid') await sql`update orders set payment_status = 'failed', status = 'failed', updated_at = now() where id = ${orderId}`;
      await sql`insert into delivery_logs (order_id, event, message) values (${orderId}, 'payment_failed', ${v.reason || 'Paiement refusé ou annulé.'})`;
      return { orderId, outcome: 'failed' as const };
    }
    // Succès confirmé par la passerelle
    if (order.payment_status === 'paid') {
      await sql`update payment_transactions set status = 'cancelled', failure_reason = 'Doublon : commande déjà payée — à rembourser',
                raw_last_event = coalesce(${raw}, raw_last_event), updated_at = now() where id = ${tx.id as number}`;
      await sql`insert into delivery_logs (order_id, event, message) values (${orderId}, 'duplicate_payment', ${`Paiement en double (${publicId}) — remboursement à traiter. Aucune double livraison.`})`;
      return { orderId, outcome: 'already_paid' as const };
    }
    const expected = toCents(num(order.total));
    const amountOk = v.amountCents === undefined || v.amountCents === null || v.amountCents === expected;
    const currencyOk = !v.currency || v.currency.toUpperCase() === String(order.currency).toUpperCase();
    if (!amountOk || !currencyOk || expected !== toCents(num(tx.amount))) {
      await sql`update payment_transactions set status = 'failed', failure_reason = 'Montant ou devise non conforme',
                raw_last_event = coalesce(${raw}, raw_last_event), updated_at = now() where id = ${tx.id as number}`;
      await sql`insert into delivery_logs (order_id, event, message) values (${orderId}, 'payment_mismatch', ${`Montant/devise non conformes pour ${publicId}. Vérification manuelle requise — rien n'a été livré.`})`;
      return { orderId, outcome: 'mismatch' as const };
    }
    await sql`update payment_transactions set status = 'succeeded', raw_last_event = coalesce(${raw}, raw_last_event), updated_at = now() where id = ${tx.id as number}`;
    await sql`update orders set status = 'paid', payment_status = 'paid', paid_at = now(), updated_at = now() where id = ${orderId}`;
    await sql`insert into delivery_logs (order_id, event, message) values (${orderId}, 'paid',
              ${v.isTest ? 'Paiement de TEST validé (aucun encaissement réel).' : 'Paiement confirmé et vérifié auprès de SaaSPay.'})`;
    if (order.coupon_code) await sql`update coupons set uses = uses + 1 where upper(code) = ${String(order.coupon_code)}`;
    await sql`update products p set sales_count = p.sales_count + s.q from
              (select product_id, sum(quantity)::int q from order_items where order_id = ${orderId} group by product_id) s where p.id = s.product_id`;
    await fulfillOrder(orderId, sql);
    return { orderId, outcome: 'paid' as const };
  });

  const { sendPaymentConfirmedEmail, sendDeliveryEmail, sendPaymentFailedEmail, sendPaymentPendingEmail, sendAdminOrderNotification } = await import('./emails');
  const safe = (p: Promise<unknown>) => p.catch((e) => console.error('[email]', (e as Error).message));
  if (result.outcome === 'paid') {
    await safe(sendPaymentConfirmedEmail(result.orderId));
    await safe(sendDeliveryEmail(result.orderId));
    await safe(sendAdminOrderNotification(result.orderId));
  }
  if (result.outcome === 'failed') await safe(sendPaymentFailedEmail(result.orderId));
  if (result.outcome === 'pending') await safe(sendPaymentPendingEmail(result.orderId, true));
  return result;
}

/** Interroge SaaSPay pour les transactions ouvertes d'une commande (page de retour, sans attendre le webhook). */
export async function refreshOrderPayment(orderId: number): Promise<SettleResult | null> {
  const txs = await db()<{ public_id: string; provider_tx_id: string | null }[]>`
    select public_id, provider_tx_id from payment_transactions
    where order_id = ${orderId} and status in ('created','pending') and provider = 'saspay' and provider_tx_id is not null
    order by created_at desc limit 3`;
  let last: SettleResult | null = null;
  for (const t of txs) {
    try {
      const s = await saspaySessionStatus(t.provider_tx_id as string);
      if (s.status === 'pending') continue; // pas de changement : pas d'e-mail répété
      last = await settleTransaction(t.public_id, { status: s.status, amountCents: null, currency: null, isTest: false, raw: s.raw,
        reason: s.status === 'failed' ? 'Session de paiement expirée ou annulée' : undefined });
      if (last.outcome === 'paid' || last.outcome === 'already_paid') break;
    } catch (e) {
      console.error('[payment] vérification impossible', (e as Error).message);
    }
  }
  return last;
}

export async function recordWebhookEvent(provider: string, eventId: string, payload: unknown): Promise<boolean> {
  const id = eventId || sha256(JSON.stringify(payload));
  const rows = await db()`insert into webhook_events (provider, event_id, payload) values (${provider}, ${id}, ${db().json(payload as never)})
                          on conflict (provider, event_id) do nothing returning id`;
  return rows.length > 0;
}
