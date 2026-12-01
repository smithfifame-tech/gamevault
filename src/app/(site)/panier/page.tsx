import type { Metadata } from 'next';
import { PageHeader } from '@/components/site/PageHeader';
import { CartView } from '@/components/site/CartView';

export const metadata: Metadata = { title: 'Panier', robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <PageHeader title="Panier" crumbs={[{ href: '/panier', label: 'Panier' }]} />
      <div className="container-x py-10"><CartView /></div>
    </>
  );
}
