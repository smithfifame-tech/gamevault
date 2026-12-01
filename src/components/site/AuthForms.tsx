'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/client';

function Password({ id, value, onChange, autoComplete, label }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; label: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} type={show ? 'text' : 'password'} required autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} className="field pr-12" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Masquer' : 'Afficher'} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center text-white/50 hover:text-white">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
      </div>
    </div>
  );
}

function safeNext(n: string | null, fallback: string) {
  return n && n.startsWith('/') && !n.startsWith('//') ? n : fallback;
}

export function LoginForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      try {
        const r = await api<{ role: string; mustChangePassword: boolean }>('/api/auth/login', { body: { email, password } });
        const dest = r.role === 'admin' && r.mustChangePassword ? '/admin/mot-de-passe' : safeNext(sp.get('next'), r.role === 'admin' ? '/admin' : '/compte');
        router.replace(dest); router.refresh();
      } catch (x) { setErr((x as Error).message); setBusy(false); }
    }}>
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" /></div>
      <Password id="pw" label="Mot de passe" value={password} onChange={setPassword} autoComplete="current-password" />
      <div className="flex justify-end"><Link href="/mot-de-passe-oublie" className="text-xs text-muted hover:text-white">Mot de passe oublié ?</Link></div>
      {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
      <button disabled={busy} className="btn-primary w-full py-3.5">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Se connecter</button>
      <p className="text-center text-sm text-muted">Pas encore de compte ? <Link href={`/inscription${sp.get('next') ? `?next=${encodeURIComponent(sp.get('next')!)}` : ''}`} className="text-white hover:text-accent">Créer un compte</Link></p>
    </form>
  );
}

export function RegisterForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', password: '', acceptTerms: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      try { await api('/api/auth/register', { body: f }); router.replace(safeNext(sp.get('next'), '/compte')); router.refresh(); }
      catch (x) { setErr((x as Error).message); setBusy(false); }
    }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="fn">Prénom</label><input id="fn" required autoComplete="given-name" value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} className="field" /></div>
        <div><label className="label" htmlFor="ln">Nom</label><input id="ln" required autoComplete="family-name" value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} className="field" /></div>
      </div>
      <div><label className="label" htmlFor="email">E-mail</label><input id="email" type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="field" /></div>
      <Password id="pw" label="Mot de passe (10 caractères, lettres et chiffres)" value={f.password} onChange={(v) => setF({ ...f, password: v })} autoComplete="new-password" />
      <label className="flex cursor-pointer items-start gap-3 text-sm text-white/70"><input type="checkbox" required checked={f.acceptTerms} onChange={(e) => setF({ ...f, acceptTerms: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" /><span>J&apos;accepte les <Link href="/cgv" className="text-white underline">CGV</Link> et la <Link href="/confidentialite" className="text-white underline">politique de confidentialité</Link>.</span></label>
      {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
      <button disabled={busy} className="btn-primary w-full py-3.5">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Créer mon compte</button>
      <p className="text-center text-sm text-muted">Déjà inscrit ? <Link href="/connexion" className="text-white hover:text-accent">Se connecter</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState('');
  if (state === 'done') return <p className="flex items-start gap-3 rounded-xl bg-emerald-400/10 p-4 text-sm text-emerald-200"><CheckCircle2 className="h-5 w-5 shrink-0" />Si un compte existe pour cette adresse, un lien de réinitialisation (valable 1 heure) vient d&apos;être envoyé.</p>;
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr('');
      try { await api('/api/auth/forgot', { body: { email } }); setState('done'); } catch (x) { setErr((x as Error).message); setState('idle'); }
    }}>
      <div><label className="label" htmlFor="email">E-mail du compte</label><input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" /></div>
      {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
      <button disabled={state === 'busy'} className="btn-primary w-full py-3.5">Recevoir le lien</button>
      <p className="text-center text-sm text-muted"><Link href="/connexion" className="hover:text-white">Retour à la connexion</Link></p>
    </form>
  );
}

export function ResetForm() {
  const sp = useSearchParams();
  const [password, setPassword] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState('');
  if (state === 'done') return <div className="space-y-4"><p className="rounded-xl bg-emerald-400/10 p-4 text-sm text-emerald-200">Mot de passe modifié. Vous pouvez vous connecter.</p><Link href="/connexion" className="btn-primary w-full">Se connecter</Link></div>;
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr('');
      try { await api('/api/auth/reset', { body: { token: sp.get('token') ?? '', password } }); setState('done'); } catch (x) { setErr((x as Error).message); setState('idle'); }
    }}>
      <Password id="pw" label="Nouveau mot de passe" value={password} onChange={setPassword} autoComplete="new-password" />
      {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
      <button disabled={state === 'busy'} className="btn-primary w-full py-3.5">Enregistrer</button>
    </form>
  );
}
