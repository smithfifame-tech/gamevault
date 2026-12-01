'use client';
import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { api } from '@/lib/client';

export function SupportForm({ name, email }: { name: string; email: string }) {
  const [f, setF] = useState({ name, email, orderNumber: '', subject: '', message: '' });
  const [state, setState] = useState<'idle' | 'busy'>('idle');
  const [ref, setRef] = useState('');
  const [err, setErr] = useState('');
  if (ref) return <div className="card flex items-start gap-4 p-6"><CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-400" /><div><p className="font-display text-lg font-semibold uppercase">Demande envoyée</p><p className="mt-1 text-sm text-white/70">Référence <b className="font-mono">{ref}</b>. Un accusé de réception vous a été envoyé ; nous revenons vers vous rapidement.</p></div></div>;
  return (
    <form className="card space-y-4 p-6" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr('');
      try { const r = await api<{ reference: string }>('/api/support', { body: f }); setRef(r.reference); } catch (x) { setErr((x as Error).message); setState('idle'); }
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="sn">Nom</label><input id="sn" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className="field" /></div>
        <div><label className="label" htmlFor="se">E-mail</label><input id="se" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="field" /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
        <div><label className="label" htmlFor="so">N° de commande</label><input id="so" value={f.orderNumber} onChange={(e) => setF({ ...f, orderNumber: e.target.value })} className="field uppercase" placeholder="GV-…" /></div>
        <div><label className="label" htmlFor="ss">Sujet</label><input id="ss" required minLength={3} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="sm">Message</label><textarea id="sm" required minLength={10} rows={6} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} className="field" /></div>
      {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
      <button disabled={state === 'busy'} className="btn-primary">{state === 'busy' && <Loader2 className="h-4 w-4 animate-spin" />}Envoyer ma demande</button>
    </form>
  );
}
