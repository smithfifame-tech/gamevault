import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/site/AuthShell';
import { ForgotForm } from '@/components/site/AuthForms';

export const metadata: Metadata = { title: 'Mot de passe oublié', robots: { index: false } };

export default function Page() {
  return (
    <AuthShell title="Mot de passe oublié" subtitle="Recevez un lien sécurisé pour choisir un nouveau mot de passe.">
      <Suspense><ForgotForm /></Suspense>
    </AuthShell>
  );
}
