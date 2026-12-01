'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, KeyRound } from 'lucide-react';
import { api } from '@/lib/client';

export function KeysManager({ productId, platforms, defaultTest }: { productId: number; platforms: { slug: string; name: string }[]; defaultTest: boolean }) {
  const router = useRouter();
  const [platform, setPlatform] = useState(platforms[0]?.slug ?? '');
  const [keys, setKeys] = useState('');
  const [isTest, setIsTest] = useState(defaultTest);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const n = keys.split(/\r?\n/).filter((l) => l.trim()).length;
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setMsg(null);
      try {
        const r = await api<{ added: number; duplicates: number }>(`/api/admin/products/${productId}/keys`, { body: { platform, keys, isTest } });
        setMsg({ ok: true, text: `${r.added} clé(s) ajoutée(s)${r.duplicates ? `, ${r.duplicates} doublon(s) ignoré(s)` : ''}. Les commandes en attente de stock sont livrées automatiquement.` });
        setKeys(''); router.refresh();
      } catch (x) { setMsg({ ok: false, text: (x as Error).message }); }
      finally { setBusy(false); }
    }}>
      <div className="flex flex-wrap gap-3">
        <select value={platform} onChange={(e) => setPlatform(e.target.value)} className="field w-auto py-2 text-sm" aria-label="Plateforme">{platforms.map((p) => <option key={p.slug} value={p.slug}>{p.name}</option>)}</select>
        <label className="flex items-center gap-2 rounded-xl border border-white/10 px-3 text-sm"><input type="checkbox" checked={isTest} onChange={(e) => setIsTest(e.target.checked)} className="accent-[rgb(var(--accent))]" />Clés de test (fictives)</label>
      </div>
      <textarea value={keys} onChange={(e) => setKeys(e.target.value)} rows={5} className="field font-mono text-sm" placeholder={'Collez les clés officielles autorisées, une par ligne\nXXXXX-XXXXX-XXXXX'} aria-label="Clés" />
      <div className="flex items-center gap-3">
        <button disabled={busy || !n} className="btn-primary btn-sm">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}Ajouter {n || ''} clé{n > 1 ? 's' : ''}</button>
        <p className="text-xs text-muted">Chiffrées (AES-256-GCM) avant stockage. Ne collez que des clés obtenues légalement.</p>
      </div>
      {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</p>}
    </form>
  );
}

export function FileUpload({ productId }: { productId: number }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); if (!file) return; setBusy(true); setMsg(null);
      const fd = new FormData(); fd.append('file', file); fd.append('confirmRights', rights ? 'yes' : 'no');
      try { await api(`/api/admin/products/${productId}/files`, { form: fd }); setMsg({ ok: true, text: 'Fichier ajouté.' }); setFile(null); router.refresh(); }
      catch (x) { setMsg({ ok: false, text: (x as Error).message }); }
      finally { setBusy(false); }
    }}>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm text-white/70 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-white" />
      <label className="flex items-start gap-3 text-sm text-white/80"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--accent))]" />Je certifie que la boutique détient les droits de distribution de ce fichier (aucun fichier protégé sans autorisation de l&apos;éditeur).</label>
      <button disabled={busy || !file || !rights} className="btn-primary btn-sm">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Téléverser (4 Mo max.)</button>
      {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</p>}
    </form>
  );
}
