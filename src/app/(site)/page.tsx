/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { ArrowRight, BadgeCheck, CalendarDays, Gamepad2, KeyRound, MonitorSmartphone, ShieldCheck, Star } from 'lucide-react';
import { Hero, type HeroFeature } from '@/components/site/Hero';
import { ProductCard } from '@/components/site/ProductCard';
import { BuyBox } from '@/components/site/BuyBox';
import { Price } from '@/components/site/Price';
import { Reveal } from '@/components/site/Reveal';
import { Newsletter } from '@/components/site/Newsletter';
import { availabilityLabel, getApprovedReviews, getCategories, getPlatforms, getProductBySlug, listProducts, platformName } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { toCard } from '@/lib/cards';
import { money, dateFr } from '@/lib/format';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

function SectionTitle({ eyebrow, title, href, cta }: { eyebrow: string; title: string; href?: string; cta?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div><p className="eyebrow mb-2">{eyebrow}</p><h2 className="h-section">{title}</h2></div>
      {href && <Link href={href} className="group hidden items-center gap-2 text-sm font-semibold text-white/70 hover:text-white sm:flex">{cta}<ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></Link>}
    </div>
  );
}

export default async function HomePage() {
  const s = await getSettings();
  const cur = s.store.currency;
  const [platforms, categories, featured, bestsellers, latest, onSale, spotlight, heroProduct, reviews, counts] = await Promise.all([
    getPlatforms(), getCategories(),
    listProducts({ featured: true, limit: 8 }), listProducts({ sort: 'populaires', limit: 8 }), listProducts({ sort: 'nouveautes', limit: 10 }),
    listProducts({ onSale: true, limit: 8 }), getProductBySlug(s.home.spotlight_slug), getProductBySlug(s.home.hero_slug),
    getApprovedReviews(undefined, 6),
    db()<{ kind: string; slug: string; n: number }[]>`
      select 'p' as kind, unnest(platforms) as slug, count(*)::int as n from products where is_active group by 2
      union all select 'c', unnest(categories), count(*)::int from products where is_active group by 2`,
  ]);
  const count = (k: string, slug: string) => counts.find((c) => c.kind === k && c.slug === slug)?.n ?? 0;

  const feature: HeroFeature | null = heroProduct ? {
    slug: heroProduct.slug, title: heroProduct.title, image: heroProduct.hero_url || heroProduct.cover_url,
    platforms: heroProduct.platforms.map((p) => platformName(platforms, p)).join(' · '),
    price: money(heroProduct.effective_price, cur), status: availabilityLabel(heroProduct).label, tone: availabilityLabel(heroProduct).tone,
  } : null;
  const popular = featured.length >= 4 ? featured : bestsellers;
  const catIcons = [Gamepad2, ShieldCheck, Star, MonitorSmartphone, KeyRound, BadgeCheck];

  return (
    <>
      <Hero feature={feature} tagline={s.store.tagline} />

      <div className="border-y border-white/[0.06] bg-panel/50">
        <div className="container-x flex items-center gap-8 overflow-x-auto py-5 scrollbar-none">
          {platforms.map((p) => (
            <Link key={p.slug} href={`/boutique?plateforme=${p.slug}`} className="shrink-0 font-display text-sm font-semibold uppercase tracking-[0.25em] text-white/40 transition hover:text-white">{p.name}</Link>
          ))}
        </div>
      </div>

      <section id="populaires" className="container-x scroll-mt-24 py-20">
        <Reveal><SectionTitle eyebrow="Sélection" title="Jeux populaires" href="/boutique?tri=populaires" cta="Tout voir" /></Reveal>
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {popular.slice(0, 8).map((p, i) => <Reveal key={p.id} delay={(i % 4) * 80}><ProductCard p={toCard(p, platforms)} currency={cur} priority={i < 4} /></Reveal>)}
        </div>
      </section>

      {spotlight && (
        <section className="relative isolate overflow-hidden py-24" aria-labelledby="spotlight-title">
          <img src={spotlight.hero_url || spotlight.cover_url} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-60" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/20" />
          <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-ink to-transparent" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ink to-transparent" />
          <div className="container-x grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
            <Reveal>
              <p className="eyebrow mb-3">Événement</p>
              <h2 id="spotlight-title" className="font-display text-4xl font-bold uppercase leading-none sm:text-6xl">{spotlight.title}</h2>
              <p className="mt-5 max-w-xl text-lg text-white/75">{spotlight.tagline}</p>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">{spotlight.description.split('\n')[0]}</p>
              <dl className="mt-8 grid max-w-xl grid-cols-2 gap-4 text-sm">
                <div className="card p-4"><dt className="label">Plateformes vérifiées</dt><dd className="font-medium">{spotlight.platforms.map((p) => platformName(platforms, p)).join(', ')}</dd></div>
                <div className="card p-4"><dt className="label">Statut éditeur</dt><dd className="font-medium">{spotlight.release_status || '—'}</dd></div>
                <div className="card p-4"><dt className="label">Éditeur</dt><dd className="font-medium">{spotlight.publisher}</dd></div>
                <div className="card p-4"><dt className="label">Disponibilité ici</dt><dd><span className={`chip tone-${availabilityLabel(spotlight).tone}`}>{availabilityLabel(spotlight).label}</span></dd></div>
              </dl>
            </Reveal>
            <Reveal delay={150} className="glass rounded-3xl p-6 shadow-card sm:p-8">
              <div className="mb-6 flex items-center justify-between gap-4">
                <Price price={spotlight.price} effective={spotlight.effective_price} onSale={spotlight.on_sale} currency={cur} size="lg" />
                <Link href={`/jeux/${spotlight.slug}`} className="text-sm font-semibold text-white/70 hover:text-white">Fiche complète →</Link>
              </div>
              <BuyBox productId={spotlight.id} slug={spotlight.slug} title={spotlight.title} cover={spotlight.cover_url} type={spotlight.product_type}
                maxPerOrder={spotlight.max_per_order} available={spotlight.available}
                platforms={spotlight.platforms.map((p) => ({ slug: p, name: platformName(platforms, p, true), stock: spotlight.stock?.[p] ?? 0, activation: platforms.find((x) => x.slug === p)?.activation ?? '' }))} />
              <p className="mt-5 text-xs leading-relaxed text-white/45">Clé officielle à activer sur la plateforme choisie. GAMEVAULT ne distribue aucun fichier du jeu : le téléchargement s&apos;effectue depuis la boutique officielle de votre console.</p>
            </Reveal>
          </div>
        </section>
      )}

      <section className="container-x py-20">
        <Reveal><SectionTitle eyebrow="Fraîchement arrivés" title="Nouveautés" href="/boutique?tri=nouveautes" cta="Toutes les nouveautés" /></Reveal>
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 scrollbar-none sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
          {latest.map((p) => (
            <Link key={p.id} href={`/jeux/${p.slug}`} className="group relative w-[78vw] shrink-0 snap-start overflow-hidden rounded-2xl border border-white/[0.07] sm:w-[420px]">
              <img src={p.hero_url || p.cover_url} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className="flex items-center gap-1.5 text-xs text-white/60"><CalendarDays className="h-3.5 w-3.5" />{p.release_date ? dateFr(p.release_date) : 'Date à confirmer'}</p>
                <p className="mt-1 font-display text-xl font-bold uppercase">{p.title}</p>
                <p className="mt-1 text-sm font-semibold text-white/85">{money(p.effective_price, cur)}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-x py-12">
        <Reveal><SectionTitle eyebrow="Le classement" title="Meilleures ventes" href="/boutique?tri=populaires" cta="Voir le classement" /></Reveal>
        <ol className="grid gap-3 md:grid-cols-2">
          {bestsellers.slice(0, 6).map((p, i) => (
            <Reveal as="li" key={p.id} delay={(i % 2) * 80}>
              <Link href={`/jeux/${p.slug}`} className="group flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-panel p-3 transition hover:border-accent/40">
                <span className="w-10 text-center font-display text-3xl font-bold text-white/15 transition group-hover:text-accent">{String(i + 1).padStart(2, '0')}</span>
                <img src={p.cover_url} alt="" loading="lazy" className="h-20 w-16 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display font-semibold uppercase">{p.title}</p>
                  <p className="truncate text-xs text-muted">{p.platforms.map((x) => platformName(platforms, x, true)).join(' · ')}</p>
                </div>
                <Price price={p.price} effective={p.effective_price} onSale={p.on_sale} currency={cur} />
              </Link>
            </Reveal>
          ))}
        </ol>
      </section>

      {onSale.length > 0 && (
        <section className="container-x py-12">
          <Reveal><SectionTitle eyebrow="Offres réelles, durée limitée" title="Promotions en cours" href="/boutique?promo=1" cta="Toutes les promos" /></Reveal>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {onSale.slice(0, 4).map((p) => <ProductCard key={p.id} p={toCard(p, platforms)} currency={cur} />)}
          </div>
        </section>
      )}

      <section className="container-x grid gap-12 py-20 lg:grid-cols-2">
        <div>
          <Reveal><SectionTitle eyebrow="Explorer" title="Par catégorie" /></Reveal>
          <div className="grid grid-cols-2 gap-3">
            {categories.filter((c) => count('c', c.slug) > 0).map((c, i) => {
              const I = catIcons[i % catIcons.length];
              return (
                <Reveal key={c.slug} delay={i * 40}>
                  <Link href={`/boutique?categorie=${c.slug}`} className="group flex items-center justify-between rounded-2xl border border-white/[0.07] bg-gradient-to-br from-panel to-panel2 p-4 transition hover:border-accent/40">
                    <span className="flex items-center gap-3"><I className="h-5 w-5 text-accent" /><span className="font-display font-semibold uppercase tracking-wide">{c.name}</span></span>
                    <span className="text-xs text-muted">{count('c', c.slug)}</span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
        <div>
          <Reveal><SectionTitle eyebrow="Votre machine" title="Par plateforme" /></Reveal>
          <div className="grid grid-cols-2 gap-3">
            {platforms.filter((p) => count('p', p.slug) > 0).map((p, i) => (
              <Reveal key={p.slug} delay={i * 40}>
                <Link href={`/boutique?plateforme=${p.slug}`} className="group relative block overflow-hidden rounded-2xl border border-white/[0.07] bg-panel p-5 transition hover:border-accent/40">
                  <span className="absolute -right-6 -top-6 h-20 w-20 rounded-full bg-accent/10 blur-2xl transition group-hover:bg-accent/30" />
                  <p className="font-display text-lg font-bold uppercase">{p.name}</p>
                  <p className="mt-1 text-xs text-muted">{count('p', p.slug)} jeu{count('p', p.slug) > 1 ? 'x' : ''}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="container-x py-12">
        <Reveal><SectionTitle eyebrow="Ils ont joué" title="Avis clients vérifiés" /></Reveal>
        {reviews.length ? (
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="card p-6">
                <div className="flex gap-0.5 text-accent" aria-label={`${r.rating} sur 5`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={`h-4 w-4 ${i < r.rating ? 'fill-current' : 'opacity-25'}`} />)}</div>
                <blockquote className="mt-3 text-sm leading-relaxed text-white/80">« {r.comment} »</blockquote>
                <figcaption className="mt-4 flex items-center gap-2 text-xs text-muted"><BadgeCheck className="h-4 w-4 text-emerald-400" />{r.author} · achat vérifié · <Link className="hover:text-white" href={`/jeux/${r.product_slug}`}>{r.product_title}</Link></figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="card flex flex-col items-start gap-4 p-8 sm:flex-row sm:items-center">
            <BadgeCheck className="h-10 w-10 shrink-0 text-emerald-400" />
            <p className="text-sm leading-relaxed text-white/70">Ici, aucun avis n&apos;est inventé : seuls les clients ayant réellement acheté un jeu peuvent le noter, et chaque avis est modéré avant publication. Les premiers avis apparaîtront après les premières commandes.</p>
          </div>
        )}
      </section>

      <section className="container-x py-16">
        <Reveal className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-panel via-panel2 to-[#1a0c10] p-8 sm:p-14">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/25 blur-[100px]" />
          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <p className="eyebrow mb-3">Newsletter</p>
              <h2 className="font-display text-3xl font-bold uppercase sm:text-4xl">Ne ratez aucune sortie.</h2>
              <p className="mt-3 text-muted">Sorties majeures, retours en stock et vraies promotions, directement dans votre boîte mail.</p>
            </div>
            <Newsletter />
          </div>
        </Reveal>
      </section>
    </>
  );
}
