import Link from 'next/link';
import { ShieldCheck, Zap, LifeBuoy } from 'lucide-react';
import { Logo } from './Logo';
import { Newsletter } from './Newsletter';

export function Footer({ name, logoUrl, tagline, email }: { name: string; logoUrl: string; tagline: string; email: string }) {
  const year = new Date().getFullYear();
  const cols = [
    { title: 'Boutique', links: [['/boutique', 'Tous les jeux'], ['/boutique?tri=populaires', 'Jeux populaires'], ['/boutique?tri=nouveautes', 'Nouveautés'], ['/boutique?promo=1', 'Promotions'], ['/recherche', 'Recherche']] },
    { title: 'Mon compte', links: [['/compte', 'Espace client'], ['/compte/commandes', 'Mes commandes'], ['/compte/produits', 'Mes produits numériques'], ['/panier', 'Panier']] },
    { title: 'Aide', links: [['/support', 'Support'], ['/faq', 'FAQ'], ['/cgv', 'Conditions générales de vente'], ['/confidentialite', 'Confidentialité'], ['/remboursement', 'Remboursements']] },
  ];
  return (
    <footer className="relative mt-24 border-t border-white/[0.06] bg-[#06070A]">
      <div className="container-x grid gap-6 border-b border-white/[0.06] py-10 sm:grid-cols-3">
        {[[Zap, 'Livraison instantanée', 'Clé ou fichier disponible dès la confirmation du paiement.'], [ShieldCheck, 'Paiement vérifié', 'Chaque paiement est confirmé côté serveur auprès de SaaSPay.'], [LifeBuoy, 'Support réactif', 'Une question sur une clé ? Notre équipe vous répond.']].map(([Icon, t, d]) => {
          const I = Icon as typeof Zap;
          return (
            <div key={t as string} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-accent/30 bg-accent/10 text-accent"><I className="h-5 w-5" /></span>
              <div><p className="font-display font-semibold uppercase tracking-wide">{t as string}</p><p className="mt-1 text-sm text-muted">{d as string}</p></div>
            </div>
          );
        })}
      </div>
      <div className="container-x grid gap-10 py-14 lg:grid-cols-[1.3fr_repeat(3,1fr)]">
        <div>
          <Logo name={name} logoUrl={logoUrl} />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">{tagline} Jeux vidéo numériques officiels, livrés automatiquement.</p>
          {email && <a href={`mailto:${email}`} className="mt-4 inline-block text-sm text-white/80 hover:text-accent">{email}</a>}
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-white">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map(([href, label]) => <li key={href}><Link href={href} className="text-sm text-muted transition hover:text-white">{label}</Link></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="container-x flex flex-col gap-4 border-t border-white/[0.06] py-8 lg:flex-row lg:items-center lg:justify-between">
        <Newsletter compact />
        <p className="text-xs text-white/40">© {year} {name}. Les noms de jeux et marques citées appartiennent à leurs détenteurs respectifs. Photos d&apos;illustration : Unsplash.</p>
      </div>
    </footer>
  );
}
