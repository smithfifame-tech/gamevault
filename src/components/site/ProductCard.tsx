'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useState } from 'react';
import { ShoppingBag, ArrowUpRight, Download, KeyRound } from 'lucide-react';
import { money } from '@/lib/format';
import { useCart } from './CartProvider';

export interface CardProduct {
  id: number; slug: string; title: string; cover: string; type: 'key' | 'download';
  platforms: { slug: string; name: string; stock: number }[];
  price: number; effective: number; onSale: boolean; discountPct: number; available: boolean; isNew: boolean;
}

export function ProductCard({ p, currency, priority = false }: { p: CardProduct; currency: string; priority?: boolean }) {
  const { add, toast } = useCart();
  const firstInStock = p.platforms.find((x) => x.stock > 0)?.slug ?? p.platforms[0]?.slug ?? '';
  const [platform, setPlatform] = useState(firstInStock);
  const current = p.platforms.find((x) => x.slug === platform);
  const canBuy = p.available && (p.type === 'download' || (current?.stock ?? 0) > 0);

  const onAdd = () => {
    if (!canBuy) return;
    add({ productId: p.id, platform, qty: 1, title: p.title, cover: p.cover, slug: p.slug });
    toast(`${p.title}${current ? ` (${current.name})` : ''} ajouté au panier.`);
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.07] bg-panel transition duration-500 hover:-translate-y-1.5 hover:border-accent/40 hover:shadow-[0_24px_60px_-20px_rgb(var(--accent)/0.45)]">
      <Link href={`/jeux/${p.slug}`} className="relative block aspect-[4/5] overflow-hidden" aria-label={`Voir ${p.title}`}>
        {p.cover ? (
          <img src={p.cover} alt="" loading={priority ? 'eager' : 'lazy'} decoding="async" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110" />
        ) : <div className="h-full w-full bg-gradient-to-br from-panel2 to-ink" />}
        <div className="absolute inset-0 bg-gradient-to-t from-panel via-panel/20 to-transparent" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <div className="flex flex-col items-start gap-1.5">
            {p.onSale && <span className="rounded-md bg-accent px-2 py-1 font-display text-xs font-bold">-{p.discountPct}%</span>}
            {p.isNew && <span className="rounded-md bg-white px-2 py-1 font-display text-[11px] font-bold uppercase text-ink">Nouveau</span>}
          </div>
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-black/40 backdrop-blur" title={p.type === 'key' ? 'Clé officielle' : 'Fichier téléchargeable'}>
            {p.type === 'key' ? <KeyRound className="h-4 w-4" /> : <Download className="h-4 w-4" />}
          </span>
        </div>
        <h3 className="absolute inset-x-0 bottom-0 p-4 font-display text-lg font-bold uppercase leading-tight tracking-wide text-balance">{p.title}</h3>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4 pt-1">
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Plateforme">
          {p.platforms.map((x) => (
            <button key={x.slug} type="button" role="radio" aria-checked={platform === x.slug} onClick={() => setPlatform(x.slug)}
              className={`rounded-md border px-2 py-1 text-[11px] font-semibold uppercase tracking-wide transition ${platform === x.slug ? 'border-accent/70 bg-accent/15 text-white' : 'border-white/10 text-white/55 hover:border-white/25 hover:text-white'} ${p.type === 'key' && x.stock <= 0 ? 'line-through decoration-white/40' : ''}`}>
              {x.name}
            </button>
          ))}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2">
          <div>
            <p className="font-display text-xl font-bold">{money(p.effective, currency)}</p>
            {p.onSale ? <s className="text-xs text-white/40">{money(p.price, currency)}</s> : <p className={`text-[11px] ${canBuy ? 'text-emerald-300/80' : 'text-red-300/80'}`}>{canBuy ? 'Livraison immédiate' : 'Rupture de stock'}</p>}
          </div>
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <button onClick={onAdd} disabled={!canBuy} className="btn-primary btn-sm whitespace-nowrap px-2 tracking-wide"><ShoppingBag className="h-4 w-4 shrink-0" />{canBuy ? <><span className="sm:hidden">Ajouter</span><span className="hidden sm:inline">Ajouter au panier</span></> : 'Indisponible'}</button>
          <Link href={`/jeux/${p.slug}`} className="btn-ghost btn-sm px-3" aria-label={`Voir les détails de ${p.title}`} title="Voir les détails"><ArrowUpRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </article>
  );
}
