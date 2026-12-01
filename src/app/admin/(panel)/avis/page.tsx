import Link from 'next/link';
import { Star } from 'lucide-react';
import { db } from '@/lib/db';
import { dateFr } from '@/lib/format';
import { AdminTitle, Badge } from '@/components/admin/ui';
import { ActionButton } from '@/components/admin/ActionButton';

export default async function AdminReviews() {
  const rows = await db()<{ id: number; rating: number; comment: string; status: string; created_at: string; email: string; title: string; slug: string; order_number: string }[]>`
    select r.id, r.rating, r.comment, r.status, r.created_at, u.email, p.title, p.slug, o.order_number
    from reviews r join users u on u.id = r.user_id join products p on p.id = r.product_id join orders o on o.id = r.order_id
    order by (r.status = 'pending') desc, r.created_at desc limit 200`;
  return (
    <>
      <AdminTitle title="Avis clients" sub="Uniquement des acheteurs vérifiés (commande payée). Publiés après validation." />
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="card p-5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="flex text-accent">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < r.rating ? 'fill-current' : 'opacity-25'}`} />)}</span>
              <Link href={`/jeux/${r.slug}`} className="font-semibold hover:text-accent">{r.title}</Link><span className="text-muted">· {r.email} · {r.order_number} · {dateFr(r.created_at)}</span>
              <Badge tone={r.status === 'approved' ? 'ok' : r.status === 'rejected' ? 'bad' : 'warn'}>{r.status === 'approved' ? 'Publié' : r.status === 'rejected' ? 'Refusé' : 'En attente'}</Badge>
            </div>
            <p className="mt-2 text-white/80">{r.comment}</p>
            <div className="mt-3 flex gap-2">
              {r.status !== 'approved' && <ActionButton path={`/api/admin/reviews/${r.id}`} method="PATCH" body={{ status: 'approved' }} label="Publier" variant="primary" />}
              {r.status !== 'rejected' && <ActionButton path={`/api/admin/reviews/${r.id}`} method="PATCH" body={{ status: 'rejected' }} label="Refuser" variant="danger" />}
            </div>
          </li>
        ))}
        {!rows.length && <li className="card p-8 text-center text-sm text-muted">Aucun avis pour le moment.</li>}
      </ul>
    </>
  );
}
