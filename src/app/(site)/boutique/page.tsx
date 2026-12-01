import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/site/PageHeader';
import { ShopFilters } from '@/components/site/ShopFilters';
import { ProductCard } from '@/components/site/ProductCard';
import { getCategories, getPlatforms, listProducts } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { toCard } from '@/lib/cards';

export const metadata: Metadata = { title: 'Boutique', description: 'Tous les jeux vidéo numériques : clés officielles PC, PlayStation, Xbox et Switch.' };
export const dynamic = 'force-dynamic';

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const [s, platforms, categories] = await Promise.all([getSettings(), getPlatforms(), getCategories()]);
  const sort = one(sp.tri);
  const products = await listProducts({ platform: one(sp.plateforme) || undefined, category: one(sp.categorie) || undefined, sort, onSale: one(sp.promo) === '1', q: one(sp.q) || undefined, limit: 120 });
  const title = sort === 'populaires' ? 'Jeux populaires' : sort === 'nouveautes' ? 'Nouveautés' : one(sp.promo) === '1' ? 'Promotions' : 'Boutique';
  return (
    <>
      <PageHeader title={title} eyebrow="Catalogue" intro="Clés officielles et contenus numériques autorisés, livrés automatiquement dès la confirmation du paiement." crumbs={[{ href: '/boutique', label: 'Boutique' }]} />
      <div className="container-x">
        <Suspense><ShopFilters platforms={platforms} categories={categories} total={products.length} /></Suspense>
        {products.length ? (
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {products.map((p, i) => <ProductCard key={p.id} p={toCard(p, platforms)} currency={s.store.currency} priority={i < 4} />)}
          </div>
        ) : (
          <div className="card mt-10 p-10 text-center">
            <p className="font-display text-xl font-semibold uppercase">Aucun jeu ne correspond</p>
            <p className="mt-2 text-sm text-muted">Essayez une autre plateforme ou retirez un filtre.</p>
            <Link href="/boutique" className="btn-primary mt-6">Voir tout le catalogue</Link>
          </div>
        )}
      </div>
    </>
  );
}
