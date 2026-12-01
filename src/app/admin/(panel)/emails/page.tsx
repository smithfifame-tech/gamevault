import Link from 'next/link';
import { db } from '@/lib/db';
import { mailTransportName } from '@/lib/mailer';
import { dateFr } from '@/lib/format';
import { AdminTitle, Table, Badge } from '@/components/admin/ui';

const LABELS: Record<string, string> = {
  account_created: 'Création de compte', order_created: 'Confirmation de commande', payment_confirmed: 'Confirmation de paiement', digital_delivery: 'Livraison numérique',
  payment_pending: 'Paiement en attente', payment_failed: 'Paiement échoué', password_reset: 'Réinitialisation du mot de passe', support_ack: 'Accusé support', support_notification: 'Notification support', admin_order: 'Notification commande (admin)',
};

export default async function AdminEmails() {
  const rows = await db()<{ id: number; template: string; recipient: string; subject: string; status: string; error: string; attempts: number; updated_at: string; order_id: number | null }[]>`
    select id, template, recipient, subject, status, error, attempts, updated_at, order_id from email_logs order by updated_at desc limit 200`;
  const t = mailTransportName();
  return (
    <>
      <AdminTitle title="E-mails automatiques" sub={t === 'none' ? 'Aucun service d\'envoi configuré : les e-mails sont journalisés (« skipped ») mais pas envoyés.' : `Envoi via ${t.toUpperCase()}.`} />
      {t === 'none' && (
        <div className="card mb-6 p-5 text-sm text-white/80">
          <p className="font-semibold">Activer l&apos;envoi</p>
          <p className="mt-1 text-muted">Dans Vercel → Settings → Environment Variables, ajoutez soit <code>RESEND_API_KEY</code> (+ <code>MAIL_FROM</code> d&apos;un domaine vérifié), soit <code>SMTP_HOST</code>, <code>SMTP_PORT</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code>, <code>MAIL_FROM</code> (Gmail : smtp.gmail.com, port 465, mot de passe d&apos;application), puis redéployez.</p>
        </div>
      )}
      <Table head={['Date', 'Modèle', 'Destinataire', 'Sujet', 'Statut']} empty={!rows.length}>
        {rows.map((e) => (
          <tr key={e.id}>
            <td className="px-4 py-3 text-xs">{dateFr(e.updated_at, true)}</td>
            <td className="px-4 py-3 text-xs">{LABELS[e.template] ?? e.template}</td>
            <td className="px-4 py-3 text-xs">{e.recipient}</td>
            <td className="max-w-[280px] truncate px-4 py-3 text-xs">{e.order_id ? <Link href={`/admin/commandes/${e.order_id}`} className="hover:text-accent">{e.subject}</Link> : e.subject}</td>
            <td className="px-4 py-3"><Badge tone={e.status === 'sent' ? 'ok' : e.status === 'failed' ? 'bad' : 'warn'}>{e.status === 'sent' ? 'Envoyé' : e.status === 'failed' ? 'Échec' : 'Non envoyé'}</Badge>{e.error && <p className="mt-1 max-w-[220px] text-[11px] text-muted">{e.error}</p>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
