import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/site/PageHeader';
import { ProductCard } from '@/components/site/ProductCard';
import { getPlatforms, listProducts } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { toCard } from '@/lib/cards';

export const metadata: Metadata = { title: 'Recherche', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = ((await searchParams).q ?? '').toString().slice(0, 80);
  const [s, platforms] = await Promise.all([getSettings(), getPlatforms()]);
  const results = q.trim() ? await listProducts({ q, limit: 60 }) : [];
  const suggestions = q.trim() ? [] : await listProducts({ sort: 'populaires', limit: 4 });
  return (
    <>
      <PageHeader title="Recherche" eyebrow="Trouver un jeu" crumbs={[{ href: '/recherche', label: 'Recherche' }]} />
      <div className="container-x py-10">
        <form action="/recherche" role="search" className="mx-auto flex max-w-2xl gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2 focus-within:border-accent/60">
          <Search className="ml-2 mt-3 h-5 w-5 shrink-0 text-muted" aria-hidden />
          <label htmlFor="q" className="sr-only">Nom du jeu, éditeur…</label>
          <input id="q" name="q" defaultValue={q} autoFocus placeholder="Nom du jeu, éditeur, studio…" className="min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-white/35" />
          <button className="btn-primary">Rechercher</button>
        </form>
        {q.trim() && <p className="mt-8 text-sm text-muted">{results.length} résultat{results.length > 1 ? 's' : ''} pour « <span className="text-white">{q}</span> »</p>}
        {q.trim() && !results.length && (
          <div className="card mt-6 p-8 text-center"><p className="text-white/80">Aucun jeu trouvé.</p><Link href="/boutique" className="btn-ghost mt-4">Parcourir la boutique</Link></div>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {(results.length ? results : suggestions).map((p) => <ProductCard key={p.id} p={toCard(p, platforms)} currency={s.store.currency} />)}
        </div>
        {!q.trim() && <p className="mt-4 text-center text-xs text-muted">Suggestions : les jeux les plus populaires du moment.</p>}
      </div>
    </>
  );
}
