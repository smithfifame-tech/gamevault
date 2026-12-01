'use client';
/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';

export interface HeroFeature { slug: string; title: string; platforms: string; price: string; status: string; image: string; tone: 'ok' | 'warn' | 'bad' }

export function Hero({ feature }: { feature: HeroFeature | null; tagline?: string }) {
  const bg = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (bg.current) bg.current.style.transform = `translate3d(0, ${y * 0.28}px, 0) scale(${1.08 + y * 0.0002})`;
      });
    };
    const onMove = (e: PointerEvent) => {
      if (!glow.current) return;
      glow.current.style.transform = `translate3d(${(e.clientX / window.innerWidth - 0.5) * 60}px, ${(e.clientY / window.innerHeight - 0.5) * 40}px, 0)`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="noise relative isolate flex min-h-[100svh] items-end overflow-hidden pb-16 pt-28 sm:items-center sm:pb-0">
      <div ref={bg} className="absolute inset-0 -z-20 scale-[1.08] will-change-transform">
        {feature?.image && <img src={feature.image} alt="" fetchPriority="high" className="h-full w-full animate-[rise_1.6s_ease-out_both] object-cover object-center" />}
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/75 to-ink/10" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-transparent to-ink/50" />
      <div ref={glow} className="pointer-events-none absolute -left-32 top-1/3 -z-10 h-[32rem] w-[32rem] animate-pulseglow rounded-full bg-accent/25 blur-[140px] transition-transform duration-700 ease-out" />
      <div className="grid-lines pointer-events-none absolute inset-0 -z-10 opacity-60" />

      <div className="container-x grid items-end gap-12 lg:grid-cols-[1.4fr_1fr]">
        <div className="max-w-3xl">
          <p className="eyebrow mb-5 flex animate-rise items-center gap-2"><Sparkles className="h-4 w-4" />Clés officielles · Livraison instantanée</p>
          <h1 className="animate-rise font-display text-[2.7rem] font-bold uppercase leading-[0.95] tracking-tight [animation-delay:120ms] sm:text-7xl lg:text-[5.6rem]">
            Le gaming,<br /><span className="bg-gradient-to-r from-white via-white to-accent bg-clip-text text-transparent">sans limites.</span>
          </h1>
          <p className="mt-6 max-w-xl animate-rise text-base text-white/70 [animation-delay:240ms] sm:text-lg">Découvrez les jeux qui façonnent la nouvelle génération.</p>
          <div className="mt-9 flex animate-rise flex-wrap gap-3 [animation-delay:360ms]">
            <Link href="/boutique" className="btn-primary px-7 py-4">Découvrir la boutique <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/boutique?tri=nouveautes" className="btn-ghost px-7 py-4">Voir les nouveautés</Link>
          </div>
        </div>
        {feature && (
          <Link href={`/jeux/${feature.slug}`} className="glass group hidden animate-rise rounded-2xl p-5 shadow-card transition hover:border-accent/40 [animation-delay:500ms] lg:block">
            <p className="eyebrow">À la une</p>
            <p className="mt-2 font-display text-2xl font-bold uppercase leading-tight">{feature.title}</p>
            <p className="mt-1 text-sm text-white/60">{feature.platforms}</p>
            <div className="mt-5 flex items-end justify-between gap-4">
              <div>
                <span className={`chip tone-${feature.tone}`}>{feature.status}</span>
                <p className="mt-3 font-display text-2xl font-bold">{feature.price}</p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-accent transition group-hover:translate-x-1"><ArrowRight className="h-5 w-5" /></span>
            </div>
          </Link>
        )}
      </div>
      <a href="#populaires" aria-label="Défiler vers les jeux" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 animate-bounce text-white/50 hover:text-white sm:block"><ChevronDown className="h-6 w-6" /></a>
    </section>
  );
}
