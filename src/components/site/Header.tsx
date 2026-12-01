'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Menu, Search, ShoppingBag, User, X, Shield } from 'lucide-react';
import { Logo } from './Logo';
import { useCart } from './CartProvider';

const NAV = [
  { href: '/', label: 'Accueil' },
  { href: '/boutique', label: 'Boutique' },
  { href: '/boutique?tri=populaires', label: 'Jeux populaires' },
  { href: '/boutique?tri=nouveautes', label: 'Nouveautés' },
  { href: '/support', label: 'Support' },
];

export function Header({ name, logoUrl, user, banner }: { name: string; logoUrl: string; user: { firstName: string; isAdmin: boolean } | null; banner?: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [q, setQ] = useState('');
  const { count, ready } = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { setOpen(false); setSearchOpen(false); }, [pathname]);
  useEffect(() => { if (searchOpen) inputRef.current?.focus(); }, [searchOpen]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/recherche?q=${encodeURIComponent(q.trim())}`);
  };
  const solid = scrolled || open || pathname !== '/';

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid ? 'border-b border-white/[0.06] bg-ink/85 backdrop-blur-xl' : 'bg-gradient-to-b from-black/60 to-transparent'}`}>
      {banner}
      <div className="container-x flex h-16 items-center gap-4 lg:h-20">
        <Link href="/" aria-label={`${name} — accueil`} className="shrink-0"><Logo name={name} logoUrl={logoUrl} /></Link>
        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {NAV.map((n) => {
            const active = n.href === '/' ? pathname === '/' : pathname === n.href.split('?')[0] && !n.href.includes('?');
            return (
              <Link key={n.href} href={n.href} className={`relative rounded-lg px-3 py-2 text-[13px] font-medium transition hover:text-white ${active ? 'text-white' : 'text-white/65'}`}>
                {n.label}
                {active && <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-accent" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <form onSubmit={submit} role="search" className={`hidden items-center overflow-hidden rounded-xl border transition-all duration-300 md:flex ${searchOpen ? 'w-64 border-white/15 bg-white/[0.06]' : 'w-10 border-transparent'}`}>
            <button type={searchOpen ? 'submit' : 'button'} onClick={() => !searchOpen && setSearchOpen(true)} aria-label="Rechercher" className="grid h-10 w-10 shrink-0 place-items-center text-white/80 hover:text-white"><Search className="h-[18px] w-[18px]" /></button>
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => !q && setSearchOpen(false)} placeholder="Rechercher un jeu…" aria-label="Rechercher un jeu" className="h-10 w-full bg-transparent pr-3 text-sm outline-none placeholder:text-white/35" />
          </form>
          <Link href="/recherche" aria-label="Rechercher" className="grid h-10 w-10 place-items-center rounded-xl text-white/80 hover:bg-white/5 md:hidden"><Search className="h-5 w-5" /></Link>
          {user?.isAdmin && <Link href="/admin" className="hidden h-10 items-center gap-2 rounded-xl px-3 text-xs font-semibold uppercase tracking-wider text-white/75 hover:bg-white/5 hover:text-white sm:flex"><Shield className="h-4 w-4 text-accent" />Admin</Link>}
          <Link href={user ? '/compte' : '/connexion'} className="flex h-10 items-center gap-2 rounded-xl px-2.5 text-sm text-white/80 hover:bg-white/5 hover:text-white">
            <User className="h-5 w-5" /><span className="hidden max-w-[110px] truncate sm:inline">{user ? user.firstName || 'Mon compte' : 'Connexion'}</span>
          </Link>
          <Link href="/panier" aria-label={`Panier (${count} article${count > 1 ? 's' : ''})`} className="relative grid h-10 w-10 place-items-center rounded-xl text-white/85 hover:bg-white/5 hover:text-white">
            <ShoppingBag className="h-5 w-5" />
            {ready && count > 0 && <span key={count} className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 animate-rise place-items-center rounded-full bg-accent px-1 text-[11px] font-bold">{count}</span>}
          </Link>
          <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Menu" className="grid h-10 w-10 place-items-center rounded-xl text-white/85 hover:bg-white/5 lg:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[calc(4rem+var(--banner,0px))] z-40 animate-rise overflow-y-auto bg-ink/98 backdrop-blur-xl lg:hidden">
          <nav className="container-x flex flex-col py-6" aria-label="Navigation mobile">
            {NAV.map((n, i) => (
              <Link key={n.href} href={n.href} style={{ animationDelay: `${i * 50}ms` }} className="animate-rise border-b border-white/[0.06] py-4 font-display text-xl font-semibold uppercase tracking-wider">{n.label}</Link>
            ))}
            <Link href={user ? '/compte' : '/connexion'} className="border-b border-white/[0.06] py-4 font-display text-xl font-semibold uppercase tracking-wider">{user ? 'Mon compte' : 'Connexion'}</Link>
            {user?.isAdmin && <Link href="/admin" className="py-4 font-display text-xl font-semibold uppercase tracking-wider text-accent">Administration</Link>}
          </nav>
        </div>
      )}
    </header>
  );
}
