'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

export function TicketActions({ id, status, note, email, reference, subject }: { id: number; status: string; note: string; email: string; reference: string; subject: string }) {
  const router = useRouter();
  const [s, setS] = useState(status);
  const [n, setN] = useState(note);
  const [saved, setSaved] = useState(false);
  return (
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <select value={s} onChange={(e) => setS(e.target.value)} className="field w-auto py-2 text-sm" aria-label="Statut"><option value="open">Ouvert</option><option value="answered">Répondu</option><option value="closed">Clos</option></select>
      <input value={n} onChange={(e) => setN(e.target.value)} placeholder="Note interne" className="field min-w-[200px] flex-1 py-2 text-sm" />
      <button className="btn-ghost btn-sm" onClick={async () => { await api(`/api/admin/support/${id}`, { method: 'PATCH', body: { status: s, admin_note: n } }); setSaved(true); router.refresh(); }}>{saved ? 'Enregistré' : 'Enregistrer'}</button>
      <a className="btn-primary btn-sm" href={`mailto:${email}?subject=${encodeURIComponent(`[${reference}] ${subject}`)}`}>Répondre par e-mail</a>
    </div>
  );
}
