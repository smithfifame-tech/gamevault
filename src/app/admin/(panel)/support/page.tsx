import Link from 'next/link';
import { db } from '@/lib/db';
import { dateFr } from '@/lib/format';
import { AdminTitle, Badge } from '@/components/admin/ui';
import { TicketActions } from '@/components/admin/TicketActions';

export default async function AdminSupport() {
  const rows = await db()<{ id: number; reference: string; email: string; name: string; order_number: string; subject: string; message: string; status: string; admin_note: string; created_at: string; order_id: number | null }[]>`
    select t.*, o.id as order_id from support_tickets t left join orders o on o.order_number = t.order_number
    order by (t.status = 'open') desc, t.created_at desc limit 200`;
  return (
    <>
      <AdminTitle title="Support client" sub="Demandes envoyées depuis la page Support." />
      <ul className="space-y-3">
        {rows.map((t) => (
          <li key={t.id} className="card p-5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono text-xs">{t.reference}</span><span className="font-semibold">{t.subject}</span>
              <Badge tone={t.status === 'open' ? 'warn' : t.status === 'answered' ? 'info' : 'ok'}>{t.status === 'open' ? 'Ouvert' : t.status === 'answered' ? 'Répondu' : 'Clos'}</Badge>
              <span className="ml-auto text-xs text-muted">{dateFr(t.created_at, true)}</span>
            </div>
            <p className="mt-1 text-xs text-muted">{t.name} · {t.email}{t.order_number && <> · commande {t.order_id ? <Link href={`/admin/commandes/${t.order_id}`} className="text-accent">{t.order_number}</Link> : t.order_number}</>}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm text-white/80">{t.message}</p>
            <TicketActions id={t.id} status={t.status} note={t.admin_note} email={t.email} reference={t.reference} subject={t.subject} />
          </li>
        ))}
        {!rows.length && <li className="card p-8 text-center text-sm text-muted">Aucune demande.</li>}
      </ul>
    </>
  );
}
