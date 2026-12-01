import 'server-only';
import { db, intArray, type Sql } from './db';
import { decryptKey } from './vault';
import { randomToken, sha256, HttpError } from './security';
import { getSettings } from './settings';
import type { FullOrder } from './orders';

export interface FulfillResult { orderId: number; complete: boolean; newlyDelivered: number; awaiting: number }

/**
 * Livraison automatique d'une commande PAYÉE. Idempotente : ne délivre que ce qui manque
 * (delivered_qty < quantity) et verrouille les clés (FOR UPDATE SKIP LOCKED) : une clé ne
 * peut être attribuée qu'à une seule ligne de commande, jamais deux fois.
 */
export async function fulfillOrder(orderId: number, sql: Sql): Promise<FulfillResult> {
  const [order] = await sql<{ id: number; status: string; payment_status: string; is_test: boolean }[]>`
    select id, status, payment_status, is_test from orders where id = ${orderId} for update`;
  if (!order || order.payment_status !== 'paid') return { orderId, complete: false, newlyDelivered: 0, awaiting: 0 };
  const items = await sql<{ id: number; product_id: number | null; platform: string; product_type: string; quantity: number; delivered_qty: number; title: string }[]>`
    select id, product_id, platform, product_type, quantity, delivered_qty, title from order_items
    where order_id = ${orderId} and delivery_status <> 'revoked' order by id for update`;
  let newly = 0;
  let awaiting = 0;
  for (const it of items) {
    const need = it.quantity - it.delivered_qty;
    if (need <= 0) continue;
    if (it.product_type === 'download') {
      await sql`update order_items set delivered_qty = quantity, delivery_status = 'delivered' where id = ${it.id}`;
      await sql`insert into delivery_logs (order_id, order_item_id, event, message)
                values (${orderId}, ${it.id}, 'download_granted', ${`Accès au téléchargement accordé (${it.title}).`})`;
      newly += need;
      continue;
    }
    const got = it.product_id === null ? [] : await sql<{ id: number }[]>`
      update license_keys set status = 'delivered', order_item_id = ${it.id}, delivered_at = now()
      where id in (
        select id from license_keys
        where product_id = ${it.product_id} and platform = ${it.platform} and is_test = ${order.is_test} and status = 'available'
        order by id limit ${need} for update skip locked)
      returning id`;
    const delivered = it.delivered_qty + got.length;
    const done = delivered >= it.quantity;
    await sql`update order_items set delivered_qty = ${delivered}, delivery_status = ${done ? 'delivered' : 'awaiting_stock'} where id = ${it.id}`;
    if (got.length) {
      newly += got.length;
      await sql`insert into delivery_logs (order_id, order_item_id, event, message)
                values (${orderId}, ${it.id}, 'key_delivered', ${`${got.length} clé(s) délivrée(s) — ${it.title} (${it.platform}).`})`;
    }
    if (!done) {
      awaiting += it.quantity - delivered;
      await sql`insert into delivery_logs (order_id, order_item_id, event, message)
                values (${orderId}, ${it.id}, 'awaiting_stock', ${`Stock insuffisant : ${it.quantity - delivered} clé(s) en attente pour ${it.title}.`})`;
    }
  }
  const complete = awaiting === 0;
  await sql`update orders set status = ${complete ? 'delivered' : 'partially_delivered'},
            delivered_at = case when ${complete} then coalesce(delivered_at, now()) else delivered_at end, updated_at = now()
            where id = ${orderId} and status in ('paid','partially_delivered','delivered')`;
  return { orderId, complete, newlyDelivered: newly, awaiting };
}

/** Après ajout de clés par l'administrateur : livre automatiquement les commandes en attente de stock. */
export async function processBackorders(productId: number): Promise<number> {
  const orders = await db()<{ order_id: number }[]>`
    select distinct oi.order_id from order_items oi join orders o on o.id = oi.order_id
    where oi.product_id = ${productId} and oi.delivery_status = 'awaiting_stock' and o.payment_status = 'paid'
    order by oi.order_id limit 100`;
  let count = 0;
  for (const { order_id } of orders) {
    const r = await db().begin((sql) => fulfillOrder(Number(order_id), sql));
    if (r.newlyDelivered > 0) {
      count++;
      const { sendDeliveryEmail } = await import('./emails');
      await sendDeliveryEmail(r.orderId).catch((e) => console.error('[email] livraison différée', (e as Error).message));
    }
  }
  return count;
}

export async function getDeliveredKeys(orderId: number): Promise<Record<number, { id: number; key: string; platform: string }[]>> {
  const rows = await db()<{ id: number; order_item_id: number; key_ciphertext: string; platform: string }[]>`
    select k.id, k.order_item_id, k.key_ciphertext, k.platform from license_keys k
    join order_items oi on oi.id = k.order_item_id
    where oi.order_id = ${orderId} and k.status = 'delivered' order by k.id`;
  const out: Record<number, { id: number; key: string; platform: string }[]> = {};
  for (const r of rows) {
    let key = '';
    try { key = decryptKey(r.key_ciphertext); } catch { key = '[clé illisible — contactez le support]'; }
    (out[Number(r.order_item_id)] ??= []).push({ id: Number(r.id), key, platform: r.platform });
  }
  return out;
}

export async function getItemFiles(productIds: number[]) {
  if (!productIds.length) return [];
  const rows = await db()<{ id: string; product_id: string; filename: string; size: string }[]>`
    select id, product_id, filename, size from digital_files where product_id = any(${intArray(productIds)}::bigint[]) and is_active order by id`;
  return rows.map((r) => ({ id: Number(r.id), product_id: Number(r.product_id), filename: r.filename, size: Number(r.size) }));
}

/** Crée un lien de téléchargement temporaire à usage unique. Le chemin du fichier n'est jamais exposé. */
export async function createDownloadLink(order: FullOrder, itemId: number, fileId: number, ip: string, ua: string) {
  const settings = await getSettings();
  const item = order.items.find((i) => i.id === itemId);
  if (!item || item.product_type !== 'download') throw new HttpError(404, 'Produit introuvable dans cette commande.');
  if (order.payment_status !== 'paid' || item.delivery_status !== 'delivered') throw new HttpError(403, 'Ce téléchargement n\'est pas encore disponible.');
  const max = settings.delivery.max_downloads * item.quantity;
  if (item.downloads_used >= max) {
    await db()`insert into download_events (order_id, order_item_id, file_id, outcome, ip, user_agent) values (${order.id}, ${itemId}, ${fileId}, 'limit_reached', ${ip}, ${ua.slice(0, 300)})`;
    throw new HttpError(429, `Limite de ${max} téléchargements atteinte pour ce produit. Contactez le support si besoin.`);
  }
  const [file] = await db()<{ id: number }[]>`
    select f.id from digital_files f join products p on p.id = f.product_id
    where f.id = ${fileId} and f.product_id = ${item.product_id} and f.is_active and p.rights_confirmed`;
  if (!file) throw new HttpError(404, 'Fichier indisponible.');
  const token = randomToken(32);
  const ttl = Math.max(5, Math.min(1440, settings.delivery.link_ttl_minutes));
  await db()`insert into download_tokens (token_hash, order_item_id, file_id, expires_at)
             values (${sha256(token)}, ${itemId}, ${fileId}, now() + make_interval(mins => ${ttl}))`;
  return { url: `/api/download/${token}`, expiresInMinutes: ttl };
}
