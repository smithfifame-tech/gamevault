import 'server-only';
import { cache } from 'react';
import { db, num, intArray, type Sql } from './db';
import { isTestKeyMode } from './mode';

export interface Platform { slug: string; name: string; short_name: string; activation: string }
export interface Category { slug: string; name: string }

export interface Product {
  id: number; slug: string; title: string; tagline: string; description: string;
  publisher: string; developer: string; release_date: string | null; release_status: string;
  product_type: 'key' | 'download'; platforms: string[]; categories: string[];
  region: string; languages: string; compatibility: string; delivery_info: string; refund_info: string;
  price: number; sale_price: number | null; sale_ends_at: string | null;
  effective_price: number; on_sale: boolean; discount_pct: number;
  max_per_order: number; cover_url: string; hero_url: string;
  is_active: boolean; is_featured: boolean; is_demo: boolean; rights_confirmed: boolean;
  sales_count: number; created_at: string;
  /** Stock vendable par plateforme (clés) ; null = illimité (fichier) */
  stock: Record<string, number> | null;
  available: boolean;
  has_file: boolean;
}

type Row = Record<string, unknown>;

export const getPlatforms = cache(async (): Promise<Platform[]> =>
  db()<Platform[]>`select slug, name, short_name, activation from platforms order by sort, name`);

export const getCategories = cache(async (): Promise<Category[]> =>
  db()<Category[]>`select slug, name from categories order by sort, name`);

export function platformName(platforms: Platform[], slug: string, short = false) {
  const p = platforms.find((x) => x.slug === slug);
  return p ? (short ? p.short_name || p.name : p.name) : slug;
}

function saleActive(r: Row) {
  if (r.sale_price === null || r.sale_price === undefined) return false;
  const sale = num(r.sale_price);
  if (sale >= num(r.price)) return false;
  if (r.sale_ends_at && new Date(r.sale_ends_at as string).getTime() <= Date.now()) return false;
  return true;
}

function mapProduct(r: Row, stockRows: { product_id: number; platform: string; n: number }[], files: Set<number>): Product {
  const id = Number(r.id);
  const onSale = saleActive(r);
  const price = num(r.price);
  const eff = onSale ? num(r.sale_price) : price;
  const type = r.product_type as 'key' | 'download';
  let stock: Record<string, number> | null = null;
  let available = false;
  if (type === 'key') {
    stock = {};
    for (const p of r.platforms as string[]) stock[p] = 0;
    for (const s of stockRows) if (Number(s.product_id) === id && s.platform in stock) stock[s.platform] = Number(s.n);
    available = Object.values(stock).some((n) => n > 0);
  } else {
    available = Boolean(r.rights_confirmed) && files.has(id);
  }
  return {
    id, slug: r.slug as string, title: r.title as string, tagline: r.tagline as string, description: r.description as string,
    publisher: r.publisher as string, developer: r.developer as string,
    release_date: r.release_date ? new Date(r.release_date as string).toISOString().slice(0, 10) : null,
    release_status: r.release_status as string, product_type: type,
    platforms: r.platforms as string[], categories: r.categories as string[],
    region: r.region as string, languages: r.languages as string, compatibility: r.compatibility as string,
    delivery_info: r.delivery_info as string, refund_info: r.refund_info as string,
    price, sale_price: r.sale_price === null ? null : num(r.sale_price), sale_ends_at: r.sale_ends_at ? String(r.sale_ends_at) : null,
    effective_price: eff, on_sale: onSale, discount_pct: onSale ? Math.round((1 - eff / price) * 100) : 0,
    max_per_order: Number(r.max_per_order), cover_url: r.cover_url as string, hero_url: r.hero_url as string,
    is_active: Boolean(r.is_active), is_featured: Boolean(r.is_featured), is_demo: Boolean(r.is_demo),
    rights_confirmed: Boolean(r.rights_confirmed), sales_count: Number(r.sales_count), created_at: String(r.created_at),
    stock, available: Boolean(r.is_active) && available, has_file: files.has(id),
  };
}

async function hydrate(rows: Row[], sql: Sql = db()): Promise<Product[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => Number(r.id));
  const test = await isTestKeyMode();
  const stock = await sql<{ product_id: number; platform: string; n: number }[]>`
    select product_id, platform, count(*)::int as n from license_keys
    where product_id = any(${intArray(ids)}::bigint[]) and status = 'available' and is_test = ${test}
    group by product_id, platform`;
  const files = await sql<{ product_id: number }[]>`
    select distinct product_id from digital_files where product_id = any(${intArray(ids)}::bigint[]) and is_active`;
  const fileSet = new Set(files.map((f) => Number(f.product_id)));
  return rows.map((r) => mapProduct(r, stock, fileSet));
}

export interface ListOptions {
  q?: string; platform?: string; category?: string; sort?: string; onSale?: boolean;
  featured?: boolean; limit?: number; includeInactive?: boolean; type?: string;
}

export async function listProducts(o: ListOptions = {}): Promise<Product[]> {
  const sql = db();
  const q = o.q?.trim().slice(0, 80);
  const like = q ? `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%` : null;
  const order = {
    populaires: sql`sales_count desc, sort asc`,
    nouveautes: sql`release_date desc nulls last, created_at desc`,
    'prix-asc': sql`coalesce(case when sale_price < price and (sale_ends_at is null or sale_ends_at > now()) then sale_price end, price) asc`,
    'prix-desc': sql`coalesce(case when sale_price < price and (sale_ends_at is null or sale_ends_at > now()) then sale_price end, price) desc`,
  }[o.sort || ''] ?? sql`is_featured desc, sort asc, title asc`;
  const rows = await sql<Row[]>`
    select * from products
    where ${o.includeInactive ? sql`true` : sql`is_active`}
      ${like ? sql`and (title ilike ${like} or publisher ilike ${like} or developer ilike ${like} or tagline ilike ${like})` : sql``}
      ${o.platform ? sql`and ${o.platform} = any(platforms)` : sql``}
      ${o.category ? sql`and ${o.category} = any(categories)` : sql``}
      ${o.type ? sql`and product_type = ${o.type}` : sql``}
      ${o.featured ? sql`and is_featured` : sql``}
      ${o.onSale ? sql`and sale_price is not null and sale_price < price and (sale_ends_at is null or sale_ends_at > now())` : sql``}
    order by ${order}
    limit ${Math.min(o.limit ?? 60, 200)}`;
  return hydrate(rows);
}

export const getProductBySlug = cache(async (slug: string): Promise<Product | null> => {
  const rows = await db()<Row[]>`select * from products where slug = ${slug} and is_active`;
  return (await hydrate(rows))[0] ?? null;
});

export async function getProductsByIds(ids: number[], sql: Sql = db()): Promise<Product[]> {
  if (!ids.length) return [];
  const rows = await sql<Row[]>`select * from products where id = any(${intArray(ids)}::bigint[])`;
  return hydrate(rows, sql);
}

export async function getProductImages(productId: number) {
  return db()<{ id: number; url: string; alt: string }[]>`
    select id, url, alt from product_images where product_id = ${productId} order by sort, id`;
}

export interface PublicReview { id: number; rating: number; comment: string; created_at: string; author: string; product_title?: string; product_slug?: string }

export async function getApprovedReviews(productId?: number, limit = 12): Promise<PublicReview[]> {
  const sql = db();
  return sql<PublicReview[]>`
    select r.id, r.rating, r.comment, r.created_at,
           trim(u.first_name || ' ' || left(u.last_name, 1) || case when u.last_name <> '' then '.' else '' end) as author,
           p.title as product_title, p.slug as product_slug
    from reviews r join users u on u.id = r.user_id join products p on p.id = r.product_id
    where r.status = 'approved' ${productId ? sql`and r.product_id = ${productId}` : sql``}
    order by r.created_at desc limit ${limit}`;
}

export function availabilityLabel(p: Product, platform?: string): { label: string; tone: 'ok' | 'warn' | 'bad' } {
  if (!p.is_active) return { label: 'Indisponible à la vente', tone: 'bad' };
  if (p.product_type === 'download') {
    return p.available ? { label: 'Téléchargement immédiat', tone: 'ok' } : { label: 'Indisponible — fichier non publié', tone: 'bad' };
  }
  const n = platform ? p.stock?.[platform] ?? 0 : Object.values(p.stock ?? {}).reduce((a, b) => a + b, 0);
  if (n <= 0) return { label: 'Rupture de stock', tone: 'bad' };
  if (n <= 3) return { label: `Plus que ${n} en stock`, tone: 'warn' };
  return { label: 'En stock — livraison immédiate', tone: 'ok' };
}
