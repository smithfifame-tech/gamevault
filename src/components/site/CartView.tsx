'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2, Tag, ArrowRight, ShoppingBag, AlertTriangle, Lock } from 'lucide-react';
import { useCart } from './CartProvider';
import { useQuote, COUPON_KEY } from './useQuote';
import { money } from '@/lib/format';

export function CartView() {
  const { items, ready, setQty, remove } = useCart();
  const [coupon, setCoupon] = useState('');
  const [couponInput, setCouponInput] = useState('');
  useEffect(() => { try { const c = localStorage.getItem(COUPON_KEY) || ''; setCoupon(c); setCouponInput(c); } catch { /* ignore */ } }, []);
  const { quote, loading, error } = useQuote(items, coupon, ready);
  const applyCoupon = (c: string) => { setCoupon(c); try { if (c) localStorage.setItem(COUPON_KEY, c); else localStorage.removeItem(COUPON_KEY); } catch { /* ignore */ } };

  if (ready && !items.length) {
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-white/20" />
        <p className="mt-4 font-display text-xl font-semibold uppercase">Votre panier est vide</p>
        <p className="mt-2 text-sm text-muted">Les jeux que vous ajoutez apparaîtront ici.</p>
        <Link href="/boutique" className="btn-primary mt-6">Découvrir la boutique</Link>
      </div>
    );
  }
  const cur = quote?.currency ?? 'XOF';
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <ul className="space-y-3" aria-busy={loading}>
        {!quote && <>{[0, 1].map((i) => <li key={i} className="skeleton h-32" />)}</>}
        {quote?.lines.map((l) => (
          <li key={`${l.productId}-${l.platform}`} className="card flex gap-4 p-3 sm:p-4">
            <Link href={`/jeux/${l.slug}`} className="shrink-0"><img src={l.cover} alt="" className="h-28 w-20 rounded-xl object-cover sm:h-32 sm:w-24" /></Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/jeux/${l.slug}`} className="block truncate font-display text-lg font-semibold uppercase hover:text-accent">{l.title}</Link>
                  <p className="text-xs text-muted">{l.type === 'key' ? `Clé ${l.platformName}` : 'Fichier téléchargeable'} · {money(l.unitPrice, cur)}{l.unitPrice < l.regularPrice && <s className="ml-1 text-white/30">{money(l.regularPrice, cur)}</s>}</p>
                </div>
                <button onClick={() => remove(l.productId, l.platform)} aria-label={`Retirer ${l.title}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/40 hover:bg-white/5 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
              </div>
              {l.error && <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-300"><AlertTriangle className="h-3.5 w-3.5" />{l.error}</p>}
              <div className="mt-auto flex items-end justify-between gap-3 pt-3">
                {l.maxQty > 1 ? (
                  <div className="flex items-center rounded-xl border border-white/10">
                    <button aria-label="Diminuer" onClick={() => setQty(l.productId, l.platform, l.qty - 1)} disabled={l.qty <= 1} className="grid h-9 w-9 place-items-center text-white/70 disabled:opacity-30"><Minus className="h-4 w-4" /></button>
                    <span className="w-7 text-center text-sm font-semibold">{l.qty}</span>
                    <button aria-label="Augmenter" onClick={() => setQty(l.productId, l.platform, l.qty + 1)} disabled={l.qty >= l.maxQty} className="grid h-9 w-9 place-items-center text-white/70 disabled:opacity-30"><Plus className="h-4 w-4" /></button>
                  </div>
                ) : <span className="text-xs text-muted">Quantité : {l.qty}</span>}
                <span className="font-display text-lg font-bold">{money(l.lineTotal, cur)}</span>
              </div>
            </div>
          </li>
        ))}
        {error && <li className="text-sm text-red-300">{error}</li>}
      </ul>
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card space-y-4 p-6">
          <p className="font-display text-lg font-semibold uppercase">Récapitulatif</p>
          <form onSubmit={(e) => { e.preventDefault(); applyCoupon(couponInput.trim().toUpperCase()); }} className="flex gap-2">
            <label htmlFor="coupon" className="sr-only">Code promo</label>
            <div className="relative flex-1"><Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Code promo" className="field py-2.5 pl-9 text-sm uppercase" /></div>
            <button className="btn-ghost btn-sm">Appliquer</button>
          </form>
          {quote?.couponError && coupon && <p className="text-xs text-amber-300">{quote.couponError} <button className="underline" onClick={() => { applyCoupon(''); setCouponInput(''); }}>Retirer</button></p>}
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between text-white/70"><dt>Sous-total</dt><dd>{quote ? money(quote.subtotal, cur) : '…'}</dd></div>
            {quote && quote.discount > 0 && <div className="flex justify-between text-emerald-300"><dt>Réduction {quote.coupon?.code}</dt><dd>−{money(quote.discount, cur)}</dd></div>}
            <div className="flex justify-between text-white/70"><dt>Livraison numérique</dt><dd>Incluse</dd></div>
            <div className="flex justify-between border-t border-white/[0.08] pt-3 text-base font-semibold"><dt>Total à payer</dt><dd className="font-display text-2xl">{quote ? money(quote.total, cur) : '…'}</dd></div>
          </dl>
          {quote && quote.blocking.length > 0 ? (
            <p className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs text-amber-200">Ajustez votre panier : {quote.blocking[0]}</p>
          ) : (
            <Link href="/checkout" aria-disabled={!quote || loading} className={`btn-primary w-full py-4 ${!quote || loading ? 'pointer-events-none opacity-50' : ''}`}>Passer commande <ArrowRight className="h-4 w-4" /></Link>
          )}
          <p className="flex items-center justify-center gap-1.5 text-xs text-muted"><Lock className="h-3.5 w-3.5" />Paiement sécurisé SaaSPay · Livraison automatique</p>
        </div>
      </aside>
    </div>
  );
}
