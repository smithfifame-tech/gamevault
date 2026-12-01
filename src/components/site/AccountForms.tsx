'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Loader2 } from 'lucide-react';
import { api } from '@/lib/client';

export function ProfileForm({ firstName, lastName, email }: { firstName: string; lastName: string; email: string }) {
  const router = useRouter();
  const [f, setF] = useState({ firstName, lastName });
  const [state, setState] = useState<'idle' | 'busy' | 'ok'>('idle');
  const [err, setErr] = useState('');
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr('');
      try { await api('/api/account/profile', { method: 'PATCH', body: f }); setState('ok'); router.refresh(); setTimeout(() => setState('idle'), 2000); }
      catch (x) { setErr((x as Error).message); setState('idle'); }
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="pf">Prénom</label><input id="pf" required value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} className="field" /></div>
        <div><label className="label" htmlFor="pl">Nom</label><input id="pl" required value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="pe">E-mail</label><input id="pe" value={email} readOnly className="field opacity-60" /><p className="mt-1 text-xs text-muted">Pour changer d&apos;adresse e-mail, contactez le support (vérification de sécurité).</p></div>
      {err && <p className="text-sm text-red-300">{err}</p>}
      <button disabled={state === 'busy'} className="btn-primary btn-sm">{state === 'busy' ? <Loader2 className="h-4 w-4 animate-spin" /> : state === 'ok' ? <Check className="h-4 w-4" /> : null}{state === 'ok' ? 'Enregistré' : 'Enregistrer'}</button>
    </form>
  );
}

export function PasswordForm({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [f, setF] = useState({ current: '', next: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'ok'>('idle');
  const [err, setErr] = useState('');
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr('');
      try { await api('/api/account/password', { body: f }); setState('ok'); setF({ current: '', next: '' }); if (redirectTo) { router.replace(redirectTo); router.refresh(); } }
      catch (x) { setErr((x as Error).message); setState('idle'); }
    }}>
      <div><label className="label" htmlFor="cur">Mot de passe actuel</label><input id="cur" type="password" required autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} className="field" /></div>
      <div><label className="label" htmlFor="nx">Nouveau mot de passe (10 caractères, lettres et chiffres)</label><input id="nx" type="password" required minLength={10} autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} className="field" /></div>
      {err && <p className="text-sm text-red-300">{err}</p>}
      {state === 'ok' && <p className="text-sm text-emerald-300">Mot de passe mis à jour.</p>}
      <button disabled={state === 'busy'} className="btn-primary btn-sm">{state === 'busy' && <Loader2 className="h-4 w-4 animate-spin" />}Changer le mot de passe</button>
    </form>
  );
}
