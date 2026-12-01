'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Package, KeyRound, LifeBuoy, LogOut, Shield } from 'lucide-react';
import { api } from '@/lib/client';

export function AccountNav({ isAdmin }: { isAdmin: boolean }) {
  const p = usePathname();
  const router = useRouter();
  const items = [
    { href: '/compte', label: 'Tableau de bord', Icon: LayoutDashboard },
    { href: '/compte/commandes', label: 'Mes commandes', Icon: Package },
    { href: '/compte/produits', label: 'Mes produits numériques', Icon: KeyRound },
    { href: '/support', label: 'Support client', Icon: LifeBuoy },
  ];
  return (
    <nav aria-label="Espace client" className="flex gap-1 overflow-x-auto scrollbar-none lg:flex-col">
      {items.map(({ href, label, Icon }) => {
        const active = href === '/compte' ? p === href : p.startsWith(href);
        return <Link key={href} href={href} className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${active ? 'bg-accent/15 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}><Icon className={`h-4 w-4 ${active ? 'text-accent' : ''}`} />{label}</Link>;
      })}
      {isAdmin && <Link href="/admin" className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm text-white/65 hover:bg-white/5 hover:text-white"><Shield className="h-4 w-4" />Administration</Link>}
      <button onClick={async () => { await api('/api/auth/logout', { method: 'POST', body: {} }).catch(() => {}); router.replace('/'); router.refresh(); }} className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-white/65 hover:bg-white/5 hover:text-red-300"><LogOut className="h-4 w-4" />Déconnexion</button>
    </nav>
  );
}
