'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { api } from '@/lib/client';

/** Bouton d'action d'administration : appel API, message de résultat, actualisation. */
export function ActionButton({ path, method = 'POST', body, label, confirm, variant = 'ghost', onDone }: {
  path: string; method?: string; body?: unknown; label: string; confirm?: string; variant?: 'ghost' | 'primary' | 'danger'; onDone?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const cls = variant === 'primary' ? 'btn-primary btn-sm' : variant === 'danger' ? 'btn btn-sm border border-red-400/30 text-red-300 hover:bg-red-500/10' : 'btn-ghost btn-sm';
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" disabled={busy} className={cls} onClick={async () => {
        if (confirm && !window.confirm(confirm)) return;
        setBusy(true); setMsg(null);
        try {
          const r = await api<{ message?: string }>(path, { method, body: body ?? {} });
          setMsg({ ok: true, text: r.message || 'Fait.' });
          if (onDone) router.push(onDone); else router.refresh();
        } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
        finally { setBusy(false); }
      }}>{busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}{label}</button>
      {msg && <span className={`max-w-xs text-xs ${msg.ok ? 'text-emerald-300' : 'text-red-300'}`}>{msg.text}</span>}
    </span>
  );
}
