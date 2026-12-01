import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { PasswordForm } from '@/components/site/AccountForms';

export const metadata: Metadata = { title: 'Changer le mot de passe', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AdminPassword() {
  const u = await getCurrentUser();
  if (!u || u.role !== 'admin') redirect('/connexion?next=/admin');
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="card w-full max-w-md p-8">
        <ShieldAlert className="h-8 w-8 text-accent" />
        <h1 className="mt-4 font-display text-2xl font-bold uppercase">Sécurisez votre accès</h1>
        <p className="mb-6 mt-2 text-sm text-muted">{u.must_change_password ? 'Première connexion : remplacez le mot de passe temporaire avant d\'accéder à l\'administration.' : 'Modifier le mot de passe administrateur.'}</p>
        <PasswordForm redirectTo="/admin" />
      </div>
    </div>
  );
}
