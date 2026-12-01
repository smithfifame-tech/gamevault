'use client';
import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { api } from '@/lib/client';

export function Newsletter({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('busy');
    try { await api('/api/newsletter', { body: { email } }); setState('done'); }
    catch (err) { setState('error'); setMsg((err as Error).message); }
  };
  if (state === 'done') return <p className="flex items-center gap-2 text-sm text-emerald-300"><Check className="h-4 w-4" />Inscription confirmée. À très vite !</p>;
  return (
    <form onSubmit={submit} className={`w-full ${compact ? 'max-w-md' : 'max-w-lg'}`}>
      <div className="flex gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 focus-within:border-accent/60">
        <label htmlFor={compact ? 'nl-f' : 'nl-h'} className="sr-only">Adresse e-mail</label>
        <input id={compact ? 'nl-f' : 'nl-h'} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Votre e-mail pour les sorties et promos" className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-white/35" />
        <button disabled={state === 'busy'} className="btn-primary btn-sm shrink-0">S&apos;inscrire <ArrowRight className="h-4 w-4" /></button>
      </div>
      {state === 'error' && <p className="mt-2 text-xs text-red-300">{msg}</p>}
      <p className="mt-2 text-[11px] text-white/35">Désinscription en un clic dans chaque e-mail. Pas de spam.</p>
    </form>
  );
}
