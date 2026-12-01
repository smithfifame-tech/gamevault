import type { Metadata, Viewport } from 'next';
import '@fontsource/chakra-petch/500.css';
import '@fontsource/chakra-petch/600.css';
import '@fontsource/chakra-petch/700.css';
import '@fontsource-variable/inter';
import './globals.css';
import { getSettings, hexToRgbTriplet, siteUrl } from '@/lib/settings';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${s.store.name} — ${s.store.tagline}`, template: `%s · ${s.store.name}` },
    description: 'Boutique premium de jeux vidéo numériques : clés officielles et contenus livrés automatiquement après paiement sécurisé.',
    openGraph: { type: 'website', siteName: s.store.name, locale: 'fr_FR' },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = { themeColor: '#08090D', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <html lang="fr" style={{ ['--accent' as string]: hexToRgbTriplet(s.store.accent) }}>
      <body>{children}</body>
    </html>
  );
}
