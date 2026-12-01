import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export function PageHeader({ title, eyebrow, intro, crumbs = [] }: { title: string; eyebrow?: string; intro?: string; crumbs?: { href: string; label: string }[] }) {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.06] pb-10 pt-28 lg:pt-36">
      <div className="grid-lines pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -top-40 right-0 h-80 w-[40rem] rounded-full bg-accent/15 blur-[120px]" />
      <div className="container-x relative">
        {crumbs.length > 0 && (
          <nav aria-label="Fil d'Ariane" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-muted">
            <Link href="/" className="hover:text-white">Accueil</Link>
            {crumbs.map((c) => <span key={c.href} className="flex items-center gap-1"><ChevronRight className="h-3 w-3" /><Link href={c.href} className="hover:text-white">{c.label}</Link></span>)}
          </nav>
        )}
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-5xl">{title}</h1>
        {intro && <p className="mt-4 max-w-2xl text-muted">{intro}</p>}
      </div>
    </section>
  );
}
