'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Lock, Smartphone, FlaskConical, Loader2, ShieldCheck, Mail } from 'lucide-react';
import { useCart } from './CartProvider';
import { useQuote, COUPON_KEY } from './useQuote';
import { api, ApiError } from '@/lib/client';
import { money } from '@/lib/format';

interface Props { user: { email: string; firstName: string; lastName: string } | null }

export function CheckoutForm({ user }: Props) {
  const { items, ready, clear } = useCart();
  const [coupon, setCoupon] = useState('');
  useEffect(() => { try { setCoupon(localStorage.getItem(COUPON_KEY) || ''); } catch { /* ignore */ } }, []);
  const { quote, mode, loading } = useQuote(items, coupon, ready);
  const [f, setF] = useState({ email: user?.email ?? '', firstName: user?.firstName ?? '', lastName: user?.lastName ?? '', phone: '', createAccount: false, password: '', acceptTerms: false });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  if (ready && !items.length && !busy) {
    return <div className="card mx-auto max-w-lg p-10 text-center"><p className="font-display text-xl font-semibold uppercase">Votre panier est vide</p><Link href="/boutique" className="btn-primary mt-6">Retour à la boutique</Link></div>;
  }
  const cur = quote?.currency ?? 'XOF';
  const needPhone = mode === 'saspay';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const r = await api<{ redirectUrl: string; paymentError?: string }>('/api/checkout', {
        body: { ...f, items: items.map(({ productId, platform, qty }) => ({ productId, platform, qty })), coupon },
      });
      clear();
      try { localStorage.removeItem(COUPON_KEY); } catch { /* ignore */ }
      window.location.href = r.redirectUrl;
    } catch (x) {
      setErr(x instanceof ApiError ? x.message : 'Une erreur est survenue. Réessayez.');
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_400px]" noValidate={false}>
      <div className="space-y-6">
        <fieldset className="card space-y-4 p-6">
          <legend className="sr-only">Vos informations</legend>
          <p className="flex items-center gap-2 font-display text-lg font-semibold uppercase"><span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-sm">1</span>Vos informations</p>
          {!user && <p className="text-sm text-muted">Déjà client ? <Link href="/connexion?next=/checkout" className="text-white underline-offset-4 hover:underline">Connectez-vous</Link> pour retrouver la commande dans votre espace.</p>}
          <div>
            <label className="label" htmlFor="email">E-mail de livraison *</label>
            <input id="email" type="email" required autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} readOnly={!!user} className={`field ${user ? 'opacity-70' : ''}`} placeholder="vous@exemple.com" />
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted"><Mail className="h-3.5 w-3.5" />Votre achat et sa confirmation sont envoyés à cette adresse.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="fn">Prénom *</label><input id="fn" required autoComplete="given-name" value={f.firstName} onChange={(e) => set('firstName', e.target.value)} className="field" /></div>
            <div><label className="label" htmlFor="ln">Nom *</label><input id="ln" required autoComplete="family-name" value={f.lastName} onChange={(e) => set('lastName', e.target.value)} className="field" /></div>
          </div>
          {!user && (
            <div className="rounded-xl border border-white/10 p-4">
              <label className="flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={f.createAccount} onChange={(e) => set('createAccount', e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" />Créer mon compte pour retrouver mes clés et téléchargements</label>
              {f.createAccount && (
                <div className="mt-3"><label className="label" htmlFor="pw">Mot de passe (10 caractères, lettres et chiffres)</label><input id="pw" type="password" autoComplete="new-password" minLength={10} required value={f.password} onChange={(e) => set('password', e.target.value)} className="field" /></div>
              )}
            </div>
          )}
        </fieldset>

        <fieldset className="card space-y-4 p-6">
          <legend className="sr-only">Paiement</legend>
          <p className="flex items-center gap-2 font-display text-lg font-semibold uppercase"><span className="grid h-7 w-7 place-items-center rounded-lg bg-accent text-sm">2</span>Paiement</p>
          <div className="flex items-start gap-4 rounded-xl border border-accent/60 bg-accent/[0.07] p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-ink"><Smartphone className="h-5 w-5" /></span>
            <div className="flex-1">
              <p className="font-semibold">SaaSPay {mode === 'test' && <span className="chip tone-warn ml-2"><FlaskConical className="h-3 w-3" />Mode test</span>}</p>
              <p className="mt-0.5 text-sm text-muted">{mode === 'test' ? 'Simulation : aucun débit réel. Vous choisirez l\'issue du paiement sur la page suivante.' : 'Mobile Money (MTN MoMo, Moov Money, Celtiis Cash…) sur la page sécurisée SaaSPay.'}</p>
            </div>
          </div>
          {mode !== 'test' && (
            <div>
              <label className="label" htmlFor="phone">Numéro Mobile Money {needPhone && '*'}</label>
              <input id="phone" type="tel" inputMode="tel" autoComplete="tel" required={needPhone} value={f.phone} onChange={(e) => set('phone', e.target.value)} className="field" placeholder="+229 01 XX XX XX XX" />
            </div>
          )}
          {mode === 'none' && <p className="text-sm text-red-300">Le paiement en ligne n&apos;est pas encore ouvert.</p>}
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="card space-y-4 p-6">
          <p className="font-display text-lg font-semibold uppercase">Votre commande</p>
          <ul className="space-y-3">
            {(quote?.lines ?? []).map((l) => (
              <li key={`${l.productId}-${l.platform}`} className="flex items-center gap-3">
                <img src={l.cover} alt="" className="h-14 w-11 rounded-lg object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{l.title}</p><p className="text-xs text-muted">{l.type === 'key' ? l.platformName : 'Téléchargement'} · Qté {l.qty}</p></div>
                <span className="text-sm font-semibold">{money(l.lineTotal, cur)}</span>
              </li>
            ))}
            {!quote && <li className="skeleton h-14" />}
          </ul>
          <dl className="space-y-2 border-t border-white/[0.08] pt-4 text-sm">
            <div className="flex justify-between text-white/70"><dt>Sous-total</dt><dd>{quote ? money(quote.subtotal, cur) : '…'}</dd></div>
            {quote && quote.discount > 0 && <div className="flex justify-between text-emerald-300"><dt>Réduction {quote.coupon?.code}</dt><dd>−{money(quote.discount, cur)}</dd></div>}
            <div className="flex justify-between pt-2 text-base font-semibold"><dt>Total</dt><dd className="font-display text-2xl">{quote ? money(quote.total, cur) : '…'}</dd></div>
          </dl>
          <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-white/70">
            <input type="checkbox" required checked={f.acceptTerms} onChange={(e) => set('acceptTerms', e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--accent))]" />
            <span>J&apos;accepte les <Link href="/cgv" target="_blank" className="text-white underline">CGV</Link> et la <Link href="/remboursement" target="_blank" className="text-white underline">politique de remboursement</Link>. Je demande la livraison immédiate du contenu numérique après paiement.</span>
          </label>
          {quote && quote.blocking.length > 0 && <p className="rounded-xl bg-amber-400/10 p-3 text-xs text-amber-200">{quote.blocking[0]} — <Link href="/panier" className="underline">modifier le panier</Link></p>}
          {err && <p role="alert" className="rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{err}</p>}
          <button disabled={busy || loading || !quote || quote.blocking.length > 0 || mode === 'none'} className="btn-primary w-full py-4 text-base">
            {busy ? <><Loader2 className="h-4 w-4 animate-spin" />Redirection…</> : <><Lock className="h-4 w-4" />Payer maintenant{quote ? ` · ${money(quote.total, cur)}` : ''}</>}
          </button>
          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted"><ShieldCheck className="h-3.5 w-3.5" />Commande livrée uniquement après confirmation du paiement par nos serveurs.</p>
        </div>
      </aside>
    </form>
  );
}
