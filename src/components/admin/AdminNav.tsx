'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, Gamepad2, Receipt, Users, Tag, Star, LifeBuoy, Mail, Settings, Store, LogOut, Menu, X } from 'lucide-react';
import { api } from '@/lib/client';

const NAV = [
  ['/admin', 'Tableau de bord', LayoutDashboard], ['/admin/produits', 'Produits', Gamepad2], ['/admin/commandes', 'Commandes', Receipt],
  ['/admin/clients', 'Clients', Users], ['/admin/promos', 'Codes promo', Tag], ['/admin/avis', 'Avis', Star],
  ['/admin/support', 'Support', LifeBuoy], ['/admin/emails', 'E-mails', Mail], ['/admin/parametres', 'Paramètres', Settings],
] as const;

export function AdminNav({ name, badges }: { name: string; badges: Record<string, number> }) {
  const p = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const links = (
    <nav className="flex flex-col gap-0.5" aria-label="Administration">
      {NAV.map(([href, label, Icon]) => {
        const active = href === '/admin' ? p === href : p.startsWith(href);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${active ? 'bg-accent/15 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}>
            <Icon className={`h-4 w-4 ${active ? 'text-accent' : ''}`} /><span className="flex-1">{label}</span>
            {badges[href] ? <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold">{badges[href]}</span> : null}
          </Link>
        );
      })}
      <div className="my-3 border-t border-white/[0.06]" />
      <Link href="/" className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-white/60 hover:bg-white/5 hover:text-white"><Store className="h-4 w-4" />Voir la boutique</Link>
      <button onClick={async () => { await api('/api/auth/logout', { body: {} }).catch(() => {}); router.replace('/connexion'); router.refresh(); }} className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm text-white/60 hover:bg-white/5 hover:text-red-300"><LogOut className="h-4 w-4" />Déconnexion</button>
    </nav>
  );
  return (
    <>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/[0.06] bg-ink/90 px-4 backdrop-blur lg:hidden">
        <span className="font-display font-bold uppercase tracking-[0.25em]">{name} <span className="text-accent">admin</span></span>
        <button onClick={() => setOpen((o) => !o)} aria-label="Menu" className="grid h-10 w-10 place-items-center">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && <div className="fixed inset-x-0 bottom-0 top-14 z-40 overflow-y-auto bg-ink p-4 lg:hidden">{links}</div>}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/[0.06] bg-[#0A0C11] p-4 lg:flex">
        <Link href="/admin" className="mb-6 flex items-center gap-2.5 px-2 pt-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent"><span className="h-3 w-3 rotate-45 bg-ink" /></span>
          <span><span className="block font-display text-sm font-bold uppercase tracking-[0.25em]">{name}</span><span className="text-[10px] uppercase tracking-widest text-muted">Administration</span></span>
        </Link>
        <div className="flex-1 overflow-y-auto">{links}</div>
      </aside>
    </>
  );
}
