'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

export interface CartItem { productId: number; platform: string; qty: number; title: string; cover: string; slug: string }
interface Toast { id: number; tone: 'ok' | 'bad'; text: string }
interface CartCtx {
  items: CartItem[]; count: number; ready: boolean;
  add: (item: CartItem) => void; setQty: (productId: number, platform: string, qty: number) => void;
  remove: (productId: number, platform: string) => void; clear: () => void;
  toast: (text: string, tone?: 'ok' | 'bad') => void;
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = 'gv_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    try { const raw = localStorage.getItem(KEY); if (raw) setItems(JSON.parse(raw).filter((i: CartItem) => i && i.productId && i.qty > 0).slice(0, 30)); } catch { /* stockage indisponible */ }
    setReady(true);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) try { setItems(JSON.parse(e.newValue || '[]')); } catch { /* ignore */ } };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignore */ } }, [items, ready]);

  const toast = useCallback((text: string, tone: 'ok' | 'bad' = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, tone, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const add = useCallback((item: CartItem) => setItems((cur) => {
    const i = cur.findIndex((x) => x.productId === item.productId && x.platform === item.platform);
    if (i >= 0) { const next = [...cur]; next[i] = { ...next[i], qty: Math.min(50, next[i].qty + item.qty) }; return next; }
    return [...cur, item].slice(0, 30);
  }), []);
  const setQty = useCallback((productId: number, platform: string, qty: number) =>
    setItems((cur) => cur.map((x) => (x.productId === productId && x.platform === platform ? { ...x, qty: Math.max(1, Math.min(50, qty)) } : x))), []);
  const remove = useCallback((productId: number, platform: string) =>
    setItems((cur) => cur.filter((x) => !(x.productId === productId && x.platform === platform))), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => ({ items, count: items.reduce((a, i) => a + i.qty, 0), ready, add, setQty, remove, clear, toast }), [items, ready, add, setQty, remove, clear, toast]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:items-end sm:pr-6">
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto flex w-full max-w-sm animate-rise items-start gap-3 rounded-2xl border border-white/10 bg-panel/95 p-4 shadow-card backdrop-blur-xl">
            {t.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" /> : <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />}
            <p className="flex-1 text-sm text-white/90">{t.text}</p>
            <button aria-label="Fermer" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} className="text-white/40 hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart doit être utilisé dans CartProvider');
  return c;
}
