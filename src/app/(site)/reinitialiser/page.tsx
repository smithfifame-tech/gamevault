import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/site/AuthShell';
import { ResetForm } from '@/components/site/AuthForms';

export const metadata: Metadata = { title: 'Nouveau mot de passe', robots: { index: false } };

export default function Page() {
  return (
    <AuthShell title="Nouveau mot de passe" subtitle="Choisissez un mot de passe d’au moins 10 caractères.">
      <Suspense><ResetForm /></Suspense>
    </AuthShell>
  );
}
