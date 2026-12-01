'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Zap } from 'lucide-react';
import { useCart } from './CartProvider';

export interface BuyBoxProps {
  productId: number; slug: string; title: string; cover: string; type: 'key' | 'download'; maxPerOrder: number; available: boolean;
  platforms: { slug: string; name: string; stock: number; activation: string }[];
}

export function BuyBox(p: BuyBoxProps) {
  const router = useRouter();
  const { add, toast } = useCart();
  const first = p.platforms.find((x) => x.stock > 0)?.slug ?? p.platforms[0]?.slug ?? '';
  const [platform, setPlatform] = useState(first);
  const [qty, setQty] = useState(1);
  const cur = p.platforms.find((x) => x.slug === platform);
  const stock = p.type === 'download' ? (p.available ? 999 : 0) : cur?.stock ?? 0;
  const max = Math.max(1, Math.min(p.maxPerOrder, stock));
  const canBuy = p.available && stock > 0;

  const put = () => add({ productId: p.productId, platform, qty: Math.min(qty, max), title: p.title, cover: p.cover, slug: p.slug });

  return (
    <div className="space-y-5">
      {p.type === 'key' && (
        <div>
          <p className="label">Plateforme</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Choisir la plateforme">
            {p.platforms.map((x) => (
              <button key={x.slug} type="button" role="radio" aria-checked={platform === x.slug} onClick={() => { setPlatform(x.slug); setQty(1); }}
                className={`rounded-xl border px-3 py-3 text-left transition ${platform === x.slug ? 'border-accent bg-accent/10 shadow-glow' : 'border-white/10 bg-white/[0.03] hover:border-white/25'}`}>
                <span className="block font-display text-sm font-semibold uppercase">{x.name}</span>
                <span className={`text-[11px] ${x.stock > 0 ? 'text-emerald-300/80' : 'text-red-300/80'}`}>{x.stock > 0 ? (x.stock <= 3 ? `Plus que ${x.stock}` : 'En stock') : 'Rupture'}</span>
              </button>
            ))}
          </div>
          {cur?.activation && <p className="mt-2 text-xs text-muted">Activation : {cur.activation}</p>}
        </div>
      )}
      {p.maxPerOrder > 1 && canBuy && (
        <div className="flex items-center gap-4">
          <p className="label mb-0">Quantité</p>
          <div className="flex items-center rounded-xl border border-white/10">
            <button type="button" aria-label="Diminuer" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-10 w-10 place-items-center text-white/70 hover:text-white"><Minus className="h-4 w-4" /></button>
            <span className="w-8 text-center font-display font-semibold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="Augmenter" onClick={() => setQty((q) => Math.min(max, q + 1))} className="grid h-10 w-10 place-items-center text-white/70 hover:text-white"><Plus className="h-4 w-4" /></button>
          </div>
          <span className="text-xs text-muted">max. {max}</span>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <button disabled={!canBuy} onClick={() => { put(); router.push('/checkout'); }} className="btn-primary py-4"><Zap className="h-4 w-4" />Acheter maintenant</button>
        <button disabled={!canBuy} onClick={() => { put(); toast(`${p.title} ajouté au panier.`); }} className="btn-ghost py-4"><ShoppingBag className="h-4 w-4" />Ajouter au panier</button>
      </div>
      {!canBuy && <p className="text-sm text-red-300">{p.type === 'key' ? 'Aucune clé autorisée en stock pour cette plateforme pour le moment.' : 'Ce produit n\'est pas disponible au téléchargement.'}</p>}
    </div>
  );
}
