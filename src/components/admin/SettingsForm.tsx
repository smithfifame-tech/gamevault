'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Save, Upload } from 'lucide-react';
import { api } from '@/lib/client';
import type { Settings } from '@/lib/settings';

export function SettingsForm({ initial, products }: { initial: Settings; products: { slug: string; title: string }[] }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const st = <K extends keyof Settings['store']>(k: K, val: Settings['store'][K]) => setV({ ...v, store: { ...v.store, [k]: val } });
  const field = (k: keyof Settings['store'], label: string, type = 'text') => (
    <div><label className="label" htmlFor={`s-${k}`}>{label}</label><input id={`s-${k}`} type={type} value={v.store[k]} onChange={(e) => st(k, e.target.value)} className="field py-2.5 text-sm" /></div>
  );
  return (
    <form className="space-y-6" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      try { await api('/api/admin/settings', { method: 'PUT', body: v }); setMsg({ ok: true, text: 'Paramètres enregistrés.' }); router.refresh(); }
      catch (x) { setMsg({ ok: false, text: (x as Error).message }); } finally { setBusy(false); }
    }}>
      <section className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-display font-semibold uppercase md:col-span-2">Identité de la boutique</h2>
        {field('name', 'Nom de la boutique')}{field('tagline', 'Slogan')}
        <div>
          <label className="label">Logo (vide = logo GAMEVAULT par défaut)</label>
          <div className="flex items-center gap-3">
            {v.store.logo_url && <img src={v.store.logo_url} alt="" className="h-10 w-auto rounded" />}
            <input value={v.store.logo_url} onChange={(e) => st('logo_url', e.target.value)} className="field py-2 text-sm" placeholder="https://… ou téléverser" />
            <label className="btn-ghost btn-sm shrink-0 cursor-pointer"><Upload className="h-3.5 w-3.5" /><input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return; const fd = new FormData(); fd.append('file', f);
              try { const r = await api<{ url: string }>('/api/admin/media', { form: fd }); st('logo_url', r.url); } catch (x) { setMsg({ ok: false, text: (x as Error).message }); }
            }} /></label>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="s-accent">Couleur d&apos;accent</label>
          <div className="flex gap-3"><input id="s-accent" type="color" value={v.store.accent} onChange={(e) => st('accent', e.target.value.toUpperCase())} className="h-11 w-14 cursor-pointer rounded-lg border border-white/10 bg-transparent" /><input value={v.store.accent} onChange={(e) => st('accent', e.target.value)} className="field py-2.5 text-sm" /></div>
        </div>
        {field('contact_email', 'E-mail de contact (reçoit aussi les notifications)', 'email')}{field('support_hours', 'Horaires du support')}
        <div>
          <label className="label" htmlFor="s-cur">Devise</label>
          <select id="s-cur" value={v.store.currency} onChange={(e) => st('currency', e.target.value)} className="field py-2.5 text-sm">
            {['XOF', 'XAF', 'GHS', 'NGN', 'USD', 'GNF', 'CDF', 'KES', 'RWF'].map((c) => <option key={c}>{c}</option>)}
          </select>
          <p className="mt-1 text-xs text-muted">Devises acceptées par SaaSPay. Les prix ne sont pas convertis automatiquement.</p>
        </div>
        {field('announcement', 'Bandeau d\'annonce (optionnel)')}
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-display font-semibold uppercase md:col-span-2">Accueil, livraison et paiement</h2>
        <div><label className="label">Jeu du bandeau principal</label><select value={v.home.hero_slug} onChange={(e) => setV({ ...v, home: { ...v.home, hero_slug: e.target.value } })} className="field py-2.5 text-sm">{products.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></div>
        <div><label className="label">Jeu de la section spéciale</label><select value={v.home.spotlight_slug} onChange={(e) => setV({ ...v, home: { ...v.home, spotlight_slug: e.target.value } })} className="field py-2.5 text-sm">{products.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}</select></div>
        <div><label className="label">Validité d&apos;un lien de téléchargement (minutes)</label><input type="number" min={5} max={1440} value={v.delivery.link_ttl_minutes} onChange={(e) => setV({ ...v, delivery: { ...v.delivery, link_ttl_minutes: Number(e.target.value) } })} className="field py-2.5 text-sm" /></div>
        <div><label className="label">Téléchargements max. par produit acheté</label><input type="number" min={1} max={100} value={v.delivery.max_downloads} onChange={(e) => setV({ ...v, delivery: { ...v.delivery, max_downloads: Number(e.target.value) } })} className="field py-2.5 text-sm" /></div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 p-3 text-sm md:col-span-2"><input type="checkbox" checked={v.payments.test_mode_enabled} onChange={(e) => setV({ ...v, payments: { test_mode_enabled: e.target.checked } })} className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" /><span>Autoriser le mode test tant que SaaSPay n&apos;est pas configuré<span className="block text-xs text-muted">Décochez pour fermer le paiement (aucune commande possible) jusqu&apos;à la configuration de SaaSPay. Dès que SaaSPay est configuré, le mode test s&apos;arrête automatiquement.</span></span></label>
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-display font-semibold uppercase">Pages légales</h2>
        <p className="text-xs text-muted">Mise en forme : « ## Titre », « - élément de liste », paragraphes séparés par une ligne vide.</p>
        {([['cgv', 'Conditions générales de vente'], ['refund', 'Politique de remboursement'], ['privacy', 'Politique de confidentialité']] as const).map(([k, label]) => (
          <div key={k}><label className="label">{label}</label><textarea rows={10} value={v.legal[k]} onChange={(e) => setV({ ...v, legal: { ...v.legal, [k]: e.target.value } })} className="field font-mono text-xs" /></div>
        ))}
      </section>

      <div className="sticky bottom-4 z-10 flex items-center gap-4 rounded-2xl border border-white/10 bg-panel/95 p-4 backdrop-blur">
        <button disabled={busy} className="btn-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Enregistrer</button>
        {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
