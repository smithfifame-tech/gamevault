import type { Metadata } from 'next';
import { PageHeader } from '@/components/site/PageHeader';
import { LegalText } from '@/components/site/LegalText';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Politique de remboursement' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Politique de remboursement" eyebrow="Informations légales" crumbs={[{ href: '/remboursement', label: 'Politique de remboursement' }]} />
      <div className="container-x max-w-3xl py-12"><LegalText text={s.legal.refund || 'Document en cours de rédaction.'} /></div>
    </>
  );
}
