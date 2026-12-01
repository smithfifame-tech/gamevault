import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/settings';
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/compte', '/paiement', '/checkout', '/panier'] }], sitemap: `${siteUrl()}/sitemap.xml` };
}
