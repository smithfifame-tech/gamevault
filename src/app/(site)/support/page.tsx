import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, Mail, BookOpen, RotateCcw } from 'lucide-react';
import { PageHeader } from '@/components/site/PageHeader';
import { SupportForm } from '@/components/site/SupportForm';
import { getCurrentUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Support client' };
export const dynamic = 'force-dynamic';

export default async function SupportPage() {
  const [u, s] = await Promise.all([getCurrentUser().catch(() => null), getSettings()]);
  return (
    <>
      <PageHeader title="Support client" eyebrow="Nous sommes là" intro="Une clé qui ne s'active pas, un paiement en attente, une question avant l'achat ? Écrivez-nous." crumbs={[{ href: '/support', label: 'Support' }]} />
      <div className="container-x grid gap-8 py-12 lg:grid-cols-[1fr_340px]">
        <SupportForm name={u ? `${u.first_name} ${u.last_name}`.trim() : ''} email={u?.email ?? ''} />
        <aside className="space-y-3">
          <div className="card flex gap-3 p-5"><Clock className="h-5 w-5 shrink-0 text-accent" /><div><p className="font-semibold">Disponibilité</p><p className="text-sm text-muted">{s.store.support_hours}</p></div></div>
          {s.store.contact_email && <div className="card flex gap-3 p-5"><Mail className="h-5 w-5 shrink-0 text-accent" /><div><p className="font-semibold">E-mail</p><a href={`mailto:${s.store.contact_email}`} className="text-sm text-muted hover:text-white">{s.store.contact_email}</a></div></div>}
          <Link href="/faq" className="card flex gap-3 p-5 hover:border-accent/40"><BookOpen className="h-5 w-5 shrink-0 text-accent" /><div><p className="font-semibold">FAQ</p><p className="text-sm text-muted">Les réponses aux questions fréquentes.</p></div></Link>
          <Link href="/remboursement" className="card flex gap-3 p-5 hover:border-accent/40"><RotateCcw className="h-5 w-5 shrink-0 text-accent" /><div><p className="font-semibold">Remboursements</p><p className="text-sm text-muted">Clé invalide, double paiement, rupture.</p></div></Link>
        </aside>
      </div>
    </>
  );
}
