import 'server-only';
import type { Product, Platform } from './catalog';
import type { CardProduct } from '@/components/site/ProductCard';

export function toCard(p: Product, platforms: Platform[]): CardProduct {
  const releaseMs = p.release_date ? new Date(p.release_date).getTime() : 0;
  return {
    id: p.id, slug: p.slug, title: p.title, cover: p.cover_url, type: p.product_type,
    platforms: p.platforms.map((s) => ({ slug: s, name: platforms.find((x) => x.slug === s)?.short_name || s, stock: p.stock ? p.stock[s] ?? 0 : 999 })),
    price: p.price, effective: p.effective_price, onSale: p.on_sale, discountPct: p.discount_pct, available: p.available,
    isNew: releaseMs > 0 && Date.now() - releaseMs < 90 * 86400_000 && releaseMs <= Date.now(),
  };
}
