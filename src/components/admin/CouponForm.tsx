'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

export function CouponForm({ currency }: { currency: string }) {
  const router = useRouter();
  const [f, setF] = useState({ code: '', kind: 'percent', value: '', min_total: '0', max_uses: '', starts_at: '', ends_at: '' });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const i = (k: keyof typeof f, label: string, type = 'text') => <div><label className="label">{label}</label><input type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="field py-2 text-sm" /></div>;
  return (
    <form className="card grid gap-3 p-5 sm:grid-cols-4" onSubmit={async (e) => {
      e.preventDefault(); setMsg(null);
      try {
        await api('/api/admin/coupons', { body: { ...f, value: Number(f.value), min_total: Number(f.min_total || 0), max_uses: f.max_uses ? Number(f.max_uses) : null, starts_at: f.starts_at ? new Date(f.starts_at).toISOString() : '', ends_at: f.ends_at ? new Date(f.ends_at).toISOString() : '', is_active: true } });
        setMsg({ ok: true, text: 'Code créé.' }); setF({ ...f, code: '', value: '' }); router.refresh();
      } catch (x) { setMsg({ ok: false, text: (x as Error).message }); }
    }}>
      {i('code', 'Code')}
      <div><label className="label">Type</label><select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className="field py-2 text-sm"><option value="percent">Pourcentage</option><option value="amount">Montant ({currency})</option></select></div>
      {i('value', 'Valeur', 'number')}{i('min_total', `Achat minimum (${currency})`, 'number')}
      {i('max_uses', 'Utilisations max. (vide = illimité)', 'number')}{i('starts_at', 'Début', 'datetime-local')}{i('ends_at', 'Fin', 'datetime-local')}
      <div className="flex items-end"><button className="btn-primary btn-sm w-full">Créer le code</button></div>
      {msg && <p className={`text-sm sm:col-span-4 ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</p>}
    </form>
  );
}
