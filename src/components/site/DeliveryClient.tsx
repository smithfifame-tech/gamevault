'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy, Check, Eye, EyeOff, Download, Loader2, RefreshCw } from 'lucide-react';
import { api } from '@/lib/client';

export function KeyReveal({ value }: { value: string }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink/70 p-2 pl-4">
      <code className={`flex-1 select-all break-all font-mono text-sm tracking-wider ${shown ? 'text-white' : 'blur-[6px]'}`} aria-label={shown ? 'Clé' : 'Clé masquée'}>{value}</code>
      <button type="button" onClick={() => setShown((s) => !s)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/60 hover:bg-white/5 hover:text-white" aria-label={shown ? 'Masquer la clé' : 'Afficher la clé'}>{shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { setShown(true); } }} className="btn-ghost btn-sm shrink-0" aria-label="Copier la clé">
        {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}<span className="hidden sm:inline">{copied ? 'Copiée' : 'Copier'}</span>
      </button>
    </div>
  );
}

export function DownloadButton({ order, token, itemId, fileId, filename, size }: { order: string; token?: string; itemId: number; fileId: number; filename: string; size: number }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => {
    setBusy(true); setErr('');
    try {
      const r = await api<{ url: string }>('/api/downloads/link', { body: { order, t: token, itemId, fileId } });
      window.location.href = r.url;
    } catch (e) { setErr((e as Error).message); }
    finally { setTimeout(() => setBusy(false), 1500); }
  };
  return (
    <div>
      <button type="button" onClick={go} disabled={busy} className="btn-primary btn-sm">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Télécharger {filename} <span className="font-sans normal-case text-white/70">({(size / 1024).toFixed(size > 1024 * 1024 ? 0 : 1)} Ko)</span></button>
      {err && <p className="mt-2 text-xs text-red-300">{err}</p>}
    </div>
  );
}

/** Actualise la page tant que le paiement est en attente (confirmation par webhook ou vérification serveur). */
export function PendingWatcher({ order, token }: { order: string; token?: string }) {
  const router = useRouter();
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (tries > 40) return;
    const t = setTimeout(async () => {
      try {
        const r = await api<{ payment_status: string }>(`/api/orders/status?order=${encodeURIComponent(order)}${token ? `&t=${encodeURIComponent(token)}` : ''}`);
        if (r.payment_status !== 'pending' && r.payment_status !== 'unpaid') { router.refresh(); return; }
      } catch { /* réessai */ }
      setTries((n) => n + 1);
    }, tries < 10 ? 3000 : 8000);
    return () => clearTimeout(t);
  }, [tries, order, token, router]);
  return <p className="flex items-center gap-2 text-xs text-muted"><RefreshCw className="h-3.5 w-3.5 animate-spin" />Vérification automatique du paiement…</p>;
}

export function RetryPayment({ order, token }: { order: string; token: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div>
      <button type="button" disabled={busy} onClick={async () => {
        setBusy(true); setErr('');
        try { const r = await api<{ redirectUrl: string }>('/api/payments/init', { body: { order, t: token } }); window.location.href = r.redirectUrl; }
        catch (e) { setErr((e as Error).message); setBusy(false); }
      }} className="btn-primary">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Payer maintenant</button>
      {err && <p className="mt-2 text-sm text-red-300">{err}</p>}
    </div>
  );
}
