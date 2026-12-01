import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/settings';
import { listProducts } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await listProducts({ limit: 200 }).catch(() => []);
  return [
    ...['', '/boutique', '/support', '/faq', '/cgv', '/confidentialite', '/remboursement'].map((p) => ({ url: `${base}${p}`, changeFrequency: 'weekly' as const })),
    ...products.map((p) => ({ url: `${base}/jeux/${p.slug}`, changeFrequency: 'daily' as const })),
  ];
}
