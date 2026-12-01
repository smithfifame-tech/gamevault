import 'server-only';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db, num, type Sql } from './db';
import { getProductsByIds, getPlatforms, platformName } from './catalog';
import { getSettings } from './settings';
import { roundMoney } from './format';
import { HttpError, randomToken, safeEqual } from './security';
import type { SessionUser } from './auth';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function code(len: number) {
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}
export function newOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  return `GV-${ymd}-${code(5)}`;
}
export function newTxPublicId() { return `TX${code(20)}`; }
export function newReference(prefix: string) { return `${prefix}-${code(6)}`; }

export const cartItemSchema = z.object({
  productId: z.coerce.number().int().positive(),
  platform: z.string().max(40).default(''),
  qty: z.coerce.number().int().min(1).max(50),
});
export type CartItemInput = z.infer<typeof cartItemSchema>;

export interface QuoteLine {
  productId: number; slug: string; title: string; type: 'key' | 'download'; platform: string; platformName: string;
  cover: string; unitPrice: number; regularPrice: number; qty: number; maxQty: number; lineTotal: number;
  available: boolean; error: string | null; isDemo: boolean;
}
export interface Quote {
  lines: QuoteLine[]; subtotal: number; discount: number; total: number; currency: string;
  coupon: { code: string; label: string } | null; couponError: string | null; blocking: string[];
}

async function findCoupon(codeRaw: string, subtotal: number, sql: Sql) {
  const c = codeRaw.trim().toUpperCase();
  if (!c) return { coupon: null, error: null };
  const [row] = await sql<Record<string, unknown>[]>`select * from coupons where upper(code) = ${c}`;
  const now = Date.now();
  if (!row || !row.is_active) return { coupon: null, error: 'Code promo inconnu ou inactif.' };
  if (row.starts_at && new Date(row.starts_at as string).getTime() > now) return { coupon: null, error: 'Ce code promo n\'est pas encore actif.' };
  if (row.ends_at && new Date(row.ends_at as string).getTime() < now) return { coupon: null, error: 'Ce code promo a expiré.' };
  if (row.max_uses !== null && Number(row.uses) >= Number(row.max_uses)) return { coupon: null, error: 'Ce code promo a atteint sa limite d\'utilisation.' };
  if (subtotal < num(row.min_total)) return { coupon: null, error: `Ce code s'applique dès ${num(row.min_total)} d'achat.` };
  return { coupon: row, error: null };
}

/** Recalcule entièrement le panier côté serveur (prix, promotions, stock, code promo). */
export async function quoteCart(items: CartItemInput[], couponCode = '', sql: Sql = db()): Promise<Quote> {
  const settings = await getSettings();
  const currency = settings.store.currency;
  const merged = new Map<string, CartItemInput>();
  for (const it of items.slice(0, 30)) {
    const k = `${it.productId}:${it.platform}`;
    const prev = merged.get(k);
    merged.set(k, { ...it, qty: Math.min(50, (prev?.qty ?? 0) + it.qty) });
  }
  const products = await getProductsByIds([...new Set([...merged.values()].map((i) => i.productId))], sql);
  const platforms = await getPlatforms();
  const lines: QuoteLine[] = [];
  const blocking: string[] = [];
  for (const it of merged.values()) {
    const p = products.find((x) => x.id === it.productId);
    if (!p || !p.is_active) { blocking.push('Un produit de votre panier n\'est plus disponible.'); continue; }
    let platform = it.platform;
    if (p.product_type === 'key') {
      if (!p.platforms.includes(platform)) platform = p.platforms[0] ?? '';
    } else platform = p.platforms[0] ?? '';
    const stock = p.product_type === 'key' ? p.stock?.[platform] ?? 0 : p.available ? 999 : 0;
    const maxQty = Math.max(0, Math.min(p.max_per_order, stock));
    let error: string | null = null;
    if (stock <= 0) error = p.product_type === 'key' ? 'Rupture de stock pour cette plateforme.' : 'Fichier indisponible.';
    else if (it.qty > maxQty) error = `Quantité maximale : ${maxQty}.`;
    const qty = Math.min(it.qty, Math.max(1, maxQty));
    if (error) blocking.push(`${p.title} : ${error}`);
    lines.push({
      productId: p.id, slug: p.slug, title: p.title, type: p.product_type, platform,
      platformName: platformName(platforms, platform, true), cover: p.cover_url,
      unitPrice: p.effective_price, regularPrice: p.price, qty, maxQty, lineTotal: roundMoney(p.effective_price * qty, currency),
      available: stock > 0, error, isDemo: p.is_demo,
    });
  }
  const subtotal = roundMoney(lines.reduce((a, l) => a + l.lineTotal, 0), currency);
  let discount = 0;
  let coupon: Quote['coupon'] = null;
  let couponError: string | null = null;
  if (couponCode.trim()) {
    const r = await findCoupon(couponCode, subtotal, sql);
    couponError = r.error;
    if (r.coupon) {
      const v = num(r.coupon.value);
      discount = r.coupon.kind === 'percent' ? roundMoney((subtotal * Math.min(v, 100)) / 100, currency) : Math.min(v, subtotal);
      coupon = { code: String(r.coupon.code).toUpperCase(), label: r.coupon.kind === 'percent' ? `-${v} %` : `-${v} ${currency}` };
    }
  }
  return { lines, subtotal, discount, total: roundMoney(subtotal - discount, currency), currency, coupon, couponError, blocking };
}

export interface OrderItem {
  id: number; product_id: number | null; title: string; platform: string; product_type: 'key' | 'download';
  unit_price: number; quantity: number; line_total: number; delivered_qty: number; delivery_status: string;
  downloads_used: number; slug: string | null; cover_url: string | null;
}
export interface FullOrder {
  id: number; order_number: string; user_id: number | null; email: string; first_name: string; last_name: string; phone: string;
  status: string; payment_status: string; subtotal: number; discount: number; total: number; currency: string;
  coupon_code: string | null; access_token: string; is_test: boolean; paid_at: string | null; delivered_at: string | null;
  created_at: string; items: OrderItem[];
}

export async function getFullOrder(by: { id?: number; number?: string }, sql: Sql = db()): Promise<FullOrder | null> {
  const rows = by.id
    ? await sql<Record<string, unknown>[]>`select * from orders where id = ${by.id}`
    : await sql<Record<string, unknown>[]>`select * from orders where order_number = ${by.number ?? ''}`;
  const o = rows[0];
  if (!o) return null;
  const items = await sql<Record<string, unknown>[]>`
    select oi.*, p.slug, p.cover_url from order_items oi left join products p on p.id = oi.product_id
    where oi.order_id = ${o.id as number} order by oi.id`;
  return {
    id: Number(o.id), order_number: o.order_number as string, user_id: o.user_id === null ? null : Number(o.user_id),
    email: o.email as string, first_name: o.first_name as string, last_name: o.last_name as string, phone: o.phone as string,
    status: o.status as string, payment_status: o.payment_status as string,
    subtotal: num(o.subtotal), discount: num(o.discount), total: num(o.total), currency: o.currency as string,
    coupon_code: (o.coupon_code as string) ?? null, access_token: o.access_token as string, is_test: Boolean(o.is_test),
    paid_at: o.paid_at ? String(o.paid_at) : null, delivered_at: o.delivered_at ? String(o.delivered_at) : null, created_at: String(o.created_at),
    items: items.map((i) => ({
      id: Number(i.id), product_id: i.product_id === null ? null : Number(i.product_id), title: i.title as string,
      platform: i.platform as string, product_type: i.product_type as 'key' | 'download',
      unit_price: num(i.unit_price), quantity: Number(i.quantity), line_total: num(i.line_total),
      delivered_qty: Number(i.delivered_qty), delivery_status: i.delivery_status as string, downloads_used: Number(i.downloads_used),
      slug: (i.slug as string) ?? null, cover_url: (i.cover_url as string) ?? null,
    })),
  };
}

/** Le propriétaire connecté, un administrateur, ou le porteur du lien sécurisé (jeton) peut consulter la commande. */
export function canViewOrder(order: FullOrder, user: SessionUser | null, token?: string | null) {
  if (user && (user.role === 'admin' || (order.user_id !== null && order.user_id === user.id))) return true;
  return Boolean(token && safeEqual(order.access_token, token));
}

export async function createOrder(input: {
  items: CartItemInput[]; coupon: string; email: string; firstName: string; lastName: string; phone: string;
  userId: number | null; ip: string; isTest: boolean;
}): Promise<FullOrder> {
  const orderId = await db().begin(async (sql) => {
    const quote = await quoteCart(input.items, input.coupon, sql);
    if (!quote.lines.length) throw new HttpError(422, 'Votre panier est vide.');
    if (quote.blocking.length) throw new HttpError(409, quote.blocking[0], { blocking: quote.blocking });
    if (input.coupon.trim() && quote.couponError) throw new HttpError(422, quote.couponError);
    if (quote.total <= 0) throw new HttpError(422, 'Le montant de la commande doit être supérieur à zéro.');
    const [o] = await sql<{ id: number }[]>`
      insert into orders (order_number, user_id, email, first_name, last_name, phone, status, payment_status,
                          subtotal, discount, total, currency, coupon_code, access_token, is_test, ip)
      values (${newOrderNumber()}, ${input.userId}, ${input.email.toLowerCase()}, ${input.firstName}, ${input.lastName}, ${input.phone},
              'pending_payment', 'unpaid', ${quote.subtotal}, ${quote.discount}, ${quote.total}, ${quote.currency},
              ${quote.coupon?.code ?? null}, ${randomToken(24)}, ${input.isTest}, ${input.ip})
      returning id`;
    for (const l of quote.lines) {
      await sql`insert into order_items (order_id, product_id, title, platform, product_type, unit_price, quantity, line_total)
                values (${o.id}, ${l.productId}, ${l.title}, ${l.platform}, ${l.type}, ${l.unitPrice}, ${l.qty}, ${l.lineTotal})`;
    }
    await sql`insert into delivery_logs (order_id, event, message) values (${o.id}, 'order_created', 'Commande créée — en attente de paiement.')`;
    return Number(o.id);
  });
  const order = await getFullOrder({ id: orderId });
  if (!order) throw new HttpError(500, 'Commande introuvable après création.');
  return order;
}
