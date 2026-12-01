/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, ChevronRight, Globe2, KeyRound, Download, Truck, RotateCcw, Cpu, Building2, CalendarDays, Star } from 'lucide-react';
import { BuyBox } from '@/components/site/BuyBox';
import { Gallery } from '@/components/site/Gallery';
import { Price } from '@/components/site/Price';
import { ProductCard } from '@/components/site/ProductCard';
import { ReviewForm } from '@/components/site/ReviewForm';
import { availabilityLabel, getApprovedReviews, getCategories, getPlatforms, getProductBySlug, getProductImages, listProducts, platformName } from '@/lib/catalog';
import { getSettings, siteUrl } from '@/lib/settings';
import { getCurrentUser } from '@/lib/auth';
import { toCard } from '@/lib/cards';
import { dateFr } from '@/lib/format';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: 'Jeu introuvable' };
  return { title: p.title, description: p.tagline || p.description.slice(0, 155), openGraph: { images: p.hero_url ? [p.hero_url] : [] }, alternates: { canonical: `/jeux/${p.slug}` } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const [s, platforms, categories, images, reviews, user, related] = await Promise.all([
    getSettings(), getPlatforms(), getCategories(), getProductImages(p.id), getApprovedReviews(p.id, 10), getCurrentUser().catch(() => null),
    listProducts({ category: p.categories[0], limit: 5 }),
  ]);
  const cur = s.store.currency;
  const avail = availabilityLabel(p);
  const bought = user ? (await db()`select 1 from orders o join order_items oi on oi.order_id = o.id where o.user_id = ${user.id} and o.payment_status = 'paid' and not o.is_test and oi.product_id = ${p.id} limit 1`).length > 0 : false;
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const gallery = [...new Set([p.hero_url, ...images.map((i) => i.url)].filter(Boolean))];
  const specs: [typeof KeyRound, string, string][] = [
    [p.product_type === 'key' ? KeyRound : Download, 'Type de produit', p.product_type === 'key' ? 'Clé / licence officielle' : 'Fichier numérique téléchargeable'],
    [Cpu, 'Plateformes', p.platforms.map((x) => platformName(platforms, x)).join(', ')],
    [Building2, 'Éditeur · Développeur', [p.publisher, p.developer].filter(Boolean).join(' · ') || '—'],
    [CalendarDays, 'Sortie', [p.release_date ? dateFr(p.release_date) : '', p.release_status].filter(Boolean).join(' — ') || '—'],
    [Globe2, 'Langues', p.languages || '—'],
    [Cpu, 'Compatibilité', p.compatibility || '—'],
    [Truck, 'Livraison', p.delivery_info || 'Livraison automatique après confirmation du paiement.'],
    [RotateCcw, 'Remboursement', p.refund_info || 'Voir la politique de remboursement.'],
  ];
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.title, image: [p.cover_url, p.hero_url].filter(Boolean), description: p.tagline,
    brand: p.publisher ? { '@type': 'Brand', name: p.publisher } : undefined,
    offers: { '@type': 'Offer', url: `${siteUrl()}/jeux/${p.slug}`, priceCurrency: cur, price: p.effective_price, availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
    ...(reviews.length ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: avg.toFixed(1), reviewCount: reviews.length } } : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <section className="relative isolate overflow-hidden pb-12 pt-[calc(6.5rem+var(--banner,0px))] lg:pt-[calc(7.5rem+var(--banner,0px))]">
        {p.hero_url && <img src={p.hero_url} alt="" className="absolute inset-0 -z-20 h-[70vh] w-full object-cover opacity-25 blur-sm" />}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/40 via-ink/90 to-ink" />
        <div className="container-x">
          <nav aria-label="Fil d'Ariane" className="mb-6 flex flex-wrap items-center gap-1 text-xs text-muted">
            <Link href="/" className="hover:text-white">Accueil</Link><ChevronRight className="h-3 w-3" />
            <Link href="/boutique" className="hover:text-white">Boutique</Link><ChevronRight className="h-3 w-3" />
            <span className="text-white/80">{p.title}</span>
          </nav>
          <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr]">
            <div className="min-w-0">
              <Gallery images={gallery} title={p.title} />
            </div>
            <div>
              <div className="flex flex-wrap gap-2">
                {p.categories.map((c) => <Link key={c} href={`/boutique?categorie=${c}`} className="chip hover:border-white/30">{categories.find((x) => x.slug === c)?.name ?? c}</Link>)}
                {p.on_sale && <span className="chip border-accent/40 bg-accent/15 text-white">Promo -{p.discount_pct}%</span>}
              </div>
              <h1 className="mt-4 font-display text-4xl font-bold uppercase leading-none sm:text-5xl">{p.title}</h1>
              {p.tagline && <p className="mt-3 text-lg text-white/70">{p.tagline}</p>}
              {reviews.length > 0 && <p className="mt-3 flex items-center gap-1.5 text-sm text-white/80"><Star className="h-4 w-4 fill-accent text-accent" />{avg.toFixed(1)} / 5 · {reviews.length} avis vérifié{reviews.length > 1 ? 's' : ''}</p>}
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Price price={p.price} effective={p.effective_price} onSale={p.on_sale} currency={cur} size="lg" />
                <span className={`chip tone-${avail.tone}`}>{avail.label}</span>
              </div>
              {p.on_sale && p.sale_ends_at && <p className="mt-2 text-xs text-white/50">Offre valable jusqu&apos;au {dateFr(p.sale_ends_at, true)}.</p>}
              <div className="card mt-6 p-5">
                <BuyBox productId={p.id} slug={p.slug} title={p.title} cover={p.cover_url} type={p.product_type} maxPerOrder={p.max_per_order} available={p.available}
                  platforms={p.platforms.map((x) => ({ slug: x, name: platformName(platforms, x, true), stock: p.product_type === 'key' ? p.stock?.[x] ?? 0 : 999, activation: platforms.find((y) => y.slug === x)?.activation ?? '' }))} />
              </div>
              <ul className="mt-5 space-y-2 text-sm text-white/70">
                <li className="flex gap-2"><BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />Produit officiel — aucune distribution de fichiers protégés sans autorisation.</li>
                <li className="flex gap-2"><BadgeCheck className="h-4 w-4 shrink-0 text-emerald-400" />Paiement confirmé côté serveur avant toute livraison.</li>
              </ul>
              {p.is_demo && <p className="mt-4 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] p-3 text-xs text-amber-200">Fiche de démonstration : prix et disponibilité à valider par l&apos;administrateur avant la mise en vente réelle.</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="container-x grid gap-10 py-10 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <h2 className="h-section mb-5">À propos du jeu</h2>
          <div className="space-y-4 leading-relaxed text-white/75">{p.description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>
          <h2 className="h-section mb-5 mt-14">Avis clients vérifiés</h2>
          {reviews.length ? (
            <div className="space-y-3">
              {reviews.map((r) => (
                <figure key={r.id} className="card p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex gap-0.5 text-accent">{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < r.rating ? 'fill-current' : 'opacity-25'}`} />)}</div>
                    <span className="text-xs text-muted">{dateFr(r.created_at)}</span>
                  </div>
                  <blockquote className="mt-2 text-sm text-white/80">{r.comment}</blockquote>
                  <figcaption className="mt-2 flex items-center gap-1.5 text-xs text-muted"><BadgeCheck className="h-3.5 w-3.5 text-emerald-400" />{r.author} · achat vérifié</figcaption>
                </figure>
              ))}
            </div>
          ) : <p className="text-sm text-muted">Pas encore d&apos;avis. Seuls les acheteurs de ce jeu peuvent en publier.</p>}
          {bought && <div className="mt-5"><ReviewForm productId={p.id} /></div>}
        </div>
        <aside>
          <h2 className="h-section mb-5">Informations</h2>
          <dl className="card divide-y divide-white/[0.06]">
            {specs.map(([I, k, v]) => (
              <div key={k} className="flex gap-4 p-4">
                <I className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div><dt className="text-xs font-semibold uppercase tracking-wider text-muted">{k}</dt><dd className="mt-1 text-sm text-white/85">{v}</dd></div>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted">Questions avant l&apos;achat ? <Link href="/support" className="text-white underline-offset-4 hover:underline">Contactez le support</Link>.</p>
        </aside>
      </section>

      {related.filter((r) => r.id !== p.id).length > 0 && (
        <section className="container-x py-10">
          <h2 className="h-section mb-6">Vous aimerez aussi</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.filter((r) => r.id !== p.id).slice(0, 4).map((r) => <ProductCard key={r.id} p={toCard(r, platforms)} currency={cur} />)}
          </div>
        </section>
      )}
    </>
  );
}
