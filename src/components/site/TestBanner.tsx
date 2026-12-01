import { FlaskConical } from 'lucide-react';

export function TestBanner({ mode, announcement }: { mode: 'saspay' | 'test' | 'none'; announcement: string }) {
  if (mode === 'saspay' && !announcement) return null;
  return (
    <div className="border-b border-amber-400/20 bg-[#1d1708]/95 text-amber-200">
      <p className="container-x flex items-center justify-center gap-2 py-1.5 text-center text-[11px] font-medium sm:text-xs">
        {mode !== 'saspay' && <FlaskConical className="h-3.5 w-3.5 shrink-0" />}
        {mode === 'test' && <span><b>Mode test</b> — paiement simulé<span className="hidden sm:inline">, clés fictives : aucune vente réelle tant que SaaSPay n&apos;est pas configuré</span>.</span>}
        {mode === 'none' && <span><b>Paiement fermé</b> — la boutique n&apos;accepte pas encore de commandes.</span>}
        {mode === 'saspay' && <span>{announcement}</span>}
      </p>
    </div>
  );
}
