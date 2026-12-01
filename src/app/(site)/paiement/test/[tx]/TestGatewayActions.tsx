'use client';
import { useState } from 'react';
import { CheckCircle2, Clock, XCircle, Ban, Loader2 } from 'lucide-react';
import { api } from '@/lib/client';

export function TestGatewayActions({ tx, token, order }: { tx: string; token: string; order: string }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const back = `/paiement/retour?order=${encodeURIComponent(order)}&t=${encodeURIComponent(token)}`;
  const run = async (outcome: 'success' | 'failed' | 'pending' | 'cancelled') => {
    setBusy(outcome); setErr('');
    try { await api('/api/payments/test', { body: { tx, t: token, outcome } }); window.location.href = back + (outcome === 'cancelled' ? '&cancelled=1' : ''); }
    catch (e) { setErr((e as Error).message); setBusy(''); }
  };
  const B = ({ o, label, Icon, cls }: { o: 'success' | 'failed' | 'pending' | 'cancelled'; label: string; Icon: typeof CheckCircle2; cls: string }) => (
    <button disabled={!!busy} onClick={() => run(o)} className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 font-semibold transition disabled:opacity-50 ${cls}`}>
      {busy === o ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}{label}
    </button>
  );
  return (
    <div className="space-y-2.5">
      <B o="success" label="Simuler un paiement réussi" Icon={CheckCircle2} cls="bg-emerald-600 text-white hover:bg-emerald-500" />
      <B o="pending" label="Simuler un paiement en attente" Icon={Clock} cls="bg-amber-500 text-white hover:bg-amber-400" />
      <B o="failed" label="Simuler un paiement refusé" Icon={XCircle} cls="bg-slate-200 text-slate-800 hover:bg-slate-300" />
      <B o="cancelled" label="Annuler et revenir à la boutique" Icon={Ban} cls="text-slate-500 hover:text-slate-800" />
      {err && <p className="text-sm text-red-600">{err}</p>}
    </div>
  );
}
