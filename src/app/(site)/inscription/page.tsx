import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthShell } from '@/components/site/AuthShell';
import { RegisterForm } from '@/components/site/AuthForms';

export const metadata: Metadata = { title: 'Créer un compte', robots: { index: false } };

export default function Page() {
  return (
    <AuthShell title="Créer un compte" subtitle="Retrouvez vos achats, vos clés et vos téléchargements à tout moment.">
      <Suspense><RegisterForm /></Suspense>
    </AuthShell>
  );
}
