'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import type { CartItem } from './CartProvider';

export interface QuoteLine {
  productId: number; slug: string; title: string; type: 'key' | 'download'; platform: string; platformName: string; cover: string;
  unitPrice: number; regularPrice: number; qty: number; maxQty: number; lineTotal: number; available: boolean; error: string | null; isDemo: boolean;
}
export interface Quote { lines: QuoteLine[]; subtotal: number; discount: number; total: number; currency: string; coupon: { code: string; label: string } | null; couponError: string | null; blocking: string[] }

/** Devis serveur du panier (prix, stock, code promo), recalculé à chaque changement. */
export function useQuote(items: CartItem[], coupon: string, ready: boolean) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [mode, setMode] = useState<'saspay' | 'test' | 'none'>('test');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify(items.map((i) => [i.productId, i.platform, i.qty])) + coupon;
  useEffect(() => {
    if (!ready) return;
    if (!items.length) { setQuote(null); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await api<{ quote: Quote; mode: 'saspay' | 'test' | 'none' }>('/api/cart/quote', { body: { items: items.map(({ productId, platform, qty }) => ({ productId, platform, qty })), coupon } });
        if (!cancelled) { setQuote(r.quote); setMode(r.mode); setError(''); }
      } catch (e) { if (!cancelled) setError((e as Error).message); }
      finally { if (!cancelled) setLoading(false); }
    }, 180);
    return () => { cancelled = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);
  return { quote, mode, loading, error };
}

export const COUPON_KEY = 'gv_coupon';
