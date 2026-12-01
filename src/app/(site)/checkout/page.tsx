import type { Metadata } from 'next';
import { PageHeader } from '@/components/site/PageHeader';
import { CheckoutForm } from '@/components/site/CheckoutForm';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Paiement', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const u = await getCurrentUser().catch(() => null);
  return (
    <>
      <PageHeader title="Paiement" eyebrow="Étape finale" crumbs={[{ href: '/panier', label: 'Panier' }, { href: '/checkout', label: 'Paiement' }]} />
      <div className="container-x py-10"><CheckoutForm user={u ? { email: u.email, firstName: u.first_name, lastName: u.last_name } : null} /></div>
    </>
  );
}
