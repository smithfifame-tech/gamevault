import type { Metadata } from 'next';
import { PageHeader } from '@/components/site/PageHeader';
import { LegalText } from '@/components/site/LegalText';
import { getSettings } from '@/lib/settings';

export const metadata: Metadata = { title: 'Conditions générales de vente' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Conditions générales de vente" eyebrow="Informations légales" crumbs={[{ href: '/cgv', label: 'Conditions générales de vente' }]} />
      <div className="container-x max-w-3xl py-12"><LegalText text={s.legal.cgv || 'Document en cours de rédaction.'} /></div>
    </>
  );
}
