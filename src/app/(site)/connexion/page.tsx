import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/site/AuthShell';
import { LoginForm } from '@/components/site/AuthForms';

export const metadata: Metadata = { title: 'Connexion', robots: { index: false } };

export default function Page() {
  return (
    <AuthShell title="Connexion" subtitle="Accédez à vos commandes et produits numériques.">
      <Suspense><LoginForm /></Suspense>
    </AuthShell>
  );
}
