'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Upload, Trash2, Save } from 'lucide-react';
import { api } from '@/lib/client';
import { slugify } from '@/lib/format';

export interface ProductFormValue {
  slug: string; title: string; tagline: string; description: string; publisher: string; developer: string; release_date: string; release_status: string;
  product_type: 'key' | 'download'; platforms: string[]; categories: string[]; region: string; languages: string; compatibility: string;
  delivery_info: string; refund_info: string; price: string; sale_price: string; sale_ends_at: string; max_per_order: string;
  cover_url: string; hero_url: string; images: string[]; is_active: boolean; is_featured: boolean; is_demo: boolean; rights_confirmed: boolean; sort: string;
}

async function upload(file: File) {
  const fd = new FormData();
  fd.append('file', file);
  const r = await api<{ url: string }>('/api/admin/media', { form: fd });
  return r.url;
}

function ImageField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex gap-3">
        {value ? <img src={value} alt="" className="h-20 w-16 shrink-0 rounded-lg object-cover" /> : <div className="h-20 w-16 shrink-0 rounded-lg bg-white/5" />}
        <div className="flex-1 space-y-2">
          <input value={value} onChange={(e) => onChange(e.target.value)} className="field py-2 text-sm" placeholder="https://… ou téléverser" />
          <label className="btn-ghost btn-sm cursor-pointer">{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}Téléverser
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return; setBusy(true); setErr('');
              try { onChange(await upload(f)); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
            }} />
          </label>
          {err && <p className="text-xs text-red-300">{err}</p>}
        </div>
      </div>
    </div>
  );
}

export function ProductForm({ id, initial, platforms, categories, currency }: { id?: number; initial: ProductFormValue; platforms: { slug: string; name: string }[]; categories: { slug: string; name: string }[]; currency: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = <K extends keyof ProductFormValue>(k: K, val: ProductFormValue[K]) => setV((x) => ({ ...x, [k]: val }));
  const toggle = (k: 'platforms' | 'categories', s: string) => set(k, v[k].includes(s) ? v[k].filter((x) => x !== s) : [...v[k], s]);
  const input = (k: keyof ProductFormValue, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div><label className="label" htmlFor={`f-${k}`}>{label}</label><input id={`f-${k}`} value={v[k] as string} onChange={(e) => set(k, e.target.value as never)} className="field py-2.5 text-sm" {...props} /></div>
  );
  const area = (k: keyof ProductFormValue, label: string, rows = 3) => (
    <div><label className="label" htmlFor={`f-${k}`}>{label}</label><textarea id={`f-${k}`} rows={rows} value={v[k] as string} onChange={(e) => set(k, e.target.value as never)} className="field text-sm" /></div>
  );
  const check = (k: 'is_active' | 'is_featured' | 'is_demo' | 'rights_confirmed', label: string, hint?: string) => (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 p-3 text-sm"><input type="checkbox" checked={v[k]} onChange={(e) => set(k, e.target.checked)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" /><span>{label}{hint && <span className="block text-xs text-muted">{hint}</span>}</span></label>
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const body = {
      ...v, price: Number(v.price || 0), sale_price: v.sale_price === '' ? null : Number(v.sale_price), max_per_order: Number(v.max_per_order || 1), sort: Number(v.sort || 100),
      release_date: v.release_date || null, sale_ends_at: v.sale_ends_at ? new Date(v.sale_ends_at).toISOString() : null, images: v.images.filter(Boolean),
    };
    try {
      const r = await api<{ id: number }>(id ? `/api/admin/products/${id}` : '/api/admin/products', { method: id ? 'PUT' : 'POST', body });
      setMsg({ ok: true, text: 'Produit enregistré.' });
      if (!id) router.push(`/admin/produits/${r.id}`); else router.refresh();
    } catch (x) { setMsg({ ok: false, text: (x as Error).message }); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-display font-semibold uppercase md:col-span-2">Informations</h2>
        <div><label className="label" htmlFor="f-title">Nom du jeu *</label><input id="f-title" required value={v.title} onChange={(e) => setV((x) => ({ ...x, title: e.target.value, slug: id ? x.slug : slugify(e.target.value) }))} className="field py-2.5 text-sm" /></div>
        {input('slug', 'Identifiant URL *', { required: true, pattern: '[a-z0-9-]+' })}
        <div className="md:col-span-2">{input('tagline', 'Accroche')}</div>
        <div className="md:col-span-2">{area('description', 'Description complète (paragraphes séparés par une ligne vide)', 7)}</div>
        {input('publisher', 'Éditeur')}{input('developer', 'Développeur')}
        {input('release_date', 'Date de sortie', { type: 'date' })}{input('release_status', 'Statut éditeur vérifié (ex. « Sorti le … »)')}
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-display font-semibold uppercase md:col-span-2">Vente</h2>
        <div>
          <label className="label" htmlFor="f-type">Type de produit numérique</label>
          <select id="f-type" value={v.product_type} onChange={(e) => set('product_type', e.target.value as 'key' | 'download')} className="field py-2.5 text-sm">
            <option value="key">Clé / licence officielle</option><option value="download">Fichier téléchargeable (droits requis)</option>
          </select>
        </div>
        {input('max_per_order', 'Quantité maximale par commande', { type: 'number', min: 1, max: 50 })}
        {input('price', `Prix (${currency}) *`, { type: 'number', min: 0, step: 'any', required: true })}
        {input('sale_price', `Prix promotionnel (${currency}) — vide = aucune promo`, { type: 'number', min: 0, step: 'any' })}
        {input('sale_ends_at', 'Fin de la promotion (optionnel)', { type: 'datetime-local' })}
        {input('sort', 'Ordre d\'affichage', { type: 'number', min: 0 })}
        <div className="md:col-span-2">
          <p className="label">Plateformes *</p>
          <div className="flex flex-wrap gap-2">{platforms.map((p) => <button type="button" key={p.slug} onClick={() => toggle('platforms', p.slug)} className={`rounded-lg border px-3 py-2 text-sm ${v.platforms.includes(p.slug) ? 'border-accent bg-accent/15' : 'border-white/10 text-white/60'}`}>{p.name}</button>)}</div>
        </div>
        <div className="md:col-span-2">
          <p className="label">Catégories</p>
          <div className="flex flex-wrap gap-2">{categories.map((c) => <button type="button" key={c.slug} onClick={() => toggle('categories', c.slug)} className={`rounded-lg border px-3 py-2 text-sm ${v.categories.includes(c.slug) ? 'border-accent bg-accent/15' : 'border-white/10 text-white/60'}`}>{c.name}</button>)}</div>
        </div>
        <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
          {check('is_active', 'Produit actif (visible et vendable)')}
          {check('is_featured', 'Mis en avant (jeux populaires)')}
          {check('is_demo', 'Fiche de démonstration', 'Affiche un avertissement sur la fiche.')}
          {v.product_type === 'download' && check('rights_confirmed', 'Je confirme que la boutique détient les droits de distribution des fichiers', 'Obligatoire pour autoriser les téléchargements.')}
        </div>
      </section>

      <section className="card grid gap-4 p-6 md:grid-cols-2">
        <h2 className="font-display font-semibold uppercase md:col-span-2">Fiche produit</h2>
        {input('languages', 'Langues disponibles')}{input('region', 'Région d\'activation')}
        <div className="md:col-span-2">{area('compatibility', 'Compatibilité / configuration requise')}</div>
        {area('delivery_info', 'Informations de livraison')}{area('refund_info', 'Conditions de remboursement')}
      </section>

      <section className="card grid gap-5 p-6 md:grid-cols-2">
        <h2 className="font-display font-semibold uppercase md:col-span-2">Images</h2>
        <p className="-mt-3 text-xs text-muted md:col-span-2">Utilisez uniquement des visuels dont vous détenez les droits ou fournis par l&apos;éditeur dans le cadre autorisé.</p>
        <ImageField label="Couverture (format portrait)" value={v.cover_url} onChange={(x) => set('cover_url', x)} />
        <ImageField label="Visuel large (bannière)" value={v.hero_url} onChange={(x) => set('hero_url', x)} />
        <div className="space-y-3 md:col-span-2">
          <p className="label">Galerie</p>
          {v.images.map((img, i) => (
            <div key={i} className="flex items-center gap-2">
              {img && <img src={img} alt="" className="h-10 w-16 rounded object-cover" />}
              <input value={img} onChange={(e) => set('images', v.images.map((x, j) => (j === i ? e.target.value : x)))} className="field py-2 text-sm" />
              <button type="button" onClick={() => set('images', v.images.filter((_, j) => j !== i))} aria-label="Retirer" className="grid h-10 w-10 shrink-0 place-items-center text-white/50 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => set('images', [...v.images, ''])} className="btn-ghost btn-sm">Ajouter une URL</button>
            <label className="btn-ghost btn-sm cursor-pointer"><Upload className="h-3.5 w-3.5" />Téléverser une image
              <input type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { const u = await upload(f); set('images', [...v.images, u]); } catch (x) { setMsg({ ok: false, text: (x as Error).message }); } } }} />
            </label>
          </div>
        </div>
      </section>

      <div className="sticky bottom-4 z-10 flex items-center gap-4 rounded-2xl border border-white/10 bg-panel/95 p-4 backdrop-blur">
        <button disabled={busy} className="btn-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Enregistrer</button>
        {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
