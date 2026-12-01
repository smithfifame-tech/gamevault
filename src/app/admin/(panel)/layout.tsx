import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { db } from '@/lib/db';
import { AdminNav } from '@/components/admin/AdminNav';

export const metadata: Metadata = { title: 'Administration', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await getCurrentUser();
  if (!u) redirect('/connexion?next=/admin');
  if (u.role !== 'admin') redirect('/compte');
  if (u.must_change_password) redirect('/admin/mot-de-passe');
  const [s, [b]] = await Promise.all([getSettings(), db()<{ support: number; reviews: number; backorders: number }[]>`
    select (select count(*)::int from support_tickets where status = 'open') as support,
           (select count(*)::int from reviews where status = 'pending') as reviews,
           (select count(distinct order_id)::int from order_items oi join orders o on o.id = oi.order_id where oi.delivery_status = 'awaiting_stock' and o.payment_status = 'paid') as backorders`]);
  return (
    <div className="min-h-screen lg:flex">
      <AdminNav name={s.store.name} badges={{ '/admin/support': b.support, '/admin/avis': b.reviews, '/admin/commandes': b.backorders }} />
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-10">{children}</main>
    </div>
  );
}
