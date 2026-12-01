'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { SlidersHorizontal, X } from 'lucide-react';

export function ShopFilters({ platforms, categories, total }: { platforms: { slug: string; name: string }[]; categories: { slug: string; name: string }[]; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp.toString());
    if (v) n.set(k, v); else n.delete(k);
    router.push(`${pathname}?${n.toString()}`, { scroll: false });
  };
  const active = ['plateforme', 'categorie', 'promo', 'q'].filter((k) => sp.get(k));
  return (
    <div className="sticky top-[calc(4rem+var(--banner,0px))] z-30 -mx-4 border-b border-white/[0.06] bg-ink/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 lg:top-[calc(5rem+var(--banner,0px))] lg:-mx-10 lg:px-10">
      <div className="flex flex-wrap items-center gap-2">
        <SlidersHorizontal className="h-4 w-4 text-muted" aria-hidden />
        <select aria-label="Plateforme" value={sp.get('plateforme') ?? ''} onChange={(e) => set('plateforme', e.target.value)} className="field w-auto py-2 text-sm">
          <option value="">Toutes plateformes</option>
          {platforms.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}
        </select>
        <select aria-label="Catégorie" value={sp.get('categorie') ?? ''} onChange={(e) => set('categorie', e.target.value)} className="field w-auto py-2 text-sm">
          <option value="">Toutes catégories</option>
          {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select aria-label="Trier" value={sp.get('tri') ?? ''} onChange={(e) => set('tri', e.target.value)} className="field w-auto py-2 text-sm">
          <option value="">Mis en avant</option>
          <option value="populaires">Populaires</option>
          <option value="nouveautes">Nouveautés</option>
          <option value="prix-asc">Prix croissant</option>
          <option value="prix-desc">Prix décroissant</option>
        </select>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-white/80">
          <input type="checkbox" checked={sp.get('promo') === '1'} onChange={(e) => set('promo', e.target.checked ? '1' : '')} className="accent-[rgb(var(--accent))]" />Promotions
        </label>
        {active.length > 0 && <button onClick={() => router.push(pathname)} className="flex items-center gap-1 rounded-xl px-3 py-2 text-sm text-white/60 hover:text-white"><X className="h-4 w-4" />Réinitialiser</button>}
        <span className="ml-auto text-xs text-muted">{total} résultat{total > 1 ? 's' : ''}</span>
      </div>
    </div>
  );
}
