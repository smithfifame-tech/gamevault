import { CartProvider } from '@/components/site/CartProvider';
import { Header } from '@/components/site/Header';
import { Footer } from '@/components/site/Footer';
import { TestBanner } from '@/components/site/TestBanner';
import { getSettings } from '@/lib/settings';
import { getCurrentUser } from '@/lib/auth';
import { getPaymentMode } from '@/lib/mode';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, user, mode] = await Promise.all([getSettings(), getCurrentUser().catch(() => null), getPaymentMode()]);
  return (
    <CartProvider>
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2">Aller au contenu</a>
      <div className="relative" style={{ ['--banner' as string]: mode !== 'saspay' || s.store.announcement ? '29px' : '0px' }}>
        <Header name={s.store.name} logoUrl={s.store.logo_url} user={user ? { firstName: user.first_name, isAdmin: user.role === 'admin' } : null}
          banner={<TestBanner mode={mode} announcement={s.store.announcement} />} />
        <main id="contenu" className="min-h-[70vh]">{children}</main>
      </div>
      <Footer name={s.store.name} logoUrl={s.store.logo_url} tagline={s.store.tagline} email={s.store.contact_email} />
    </CartProvider>
  );
}
