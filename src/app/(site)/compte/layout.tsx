import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { AccountNav } from '@/components/site/AccountNav';

export const dynamic = 'force-dynamic';

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const u = await getCurrentUser();
  if (!u) redirect('/connexion?next=/compte');
  return (
    <div className="container-x pb-10 pt-[calc(6.5rem+var(--banner,0px))] lg:pt-[calc(8rem+var(--banner,0px))]">
      <div className="mb-8">
        <p className="eyebrow">Espace client</p>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase sm:text-4xl">Bonjour {u.first_name || 'joueur'}</h1>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-28 lg:self-start"><AccountNav isAdmin={u.role === 'admin'} /></aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
