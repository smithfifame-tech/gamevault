import { money } from '@/lib/format';

export function Price({ price, effective, onSale, currency, size = 'md' }: { price: number; effective: number; onSale: boolean; currency: string; size?: 'md' | 'lg' }) {
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2">
      <span className={`font-display font-bold text-white ${size === 'lg' ? 'text-3xl' : 'text-lg'}`}>{money(effective, currency)}</span>
      {onSale && <s className={`text-white/40 ${size === 'lg' ? 'text-base' : 'text-xs'}`} aria-label={`Prix précédent ${money(price, currency)}`}>{money(price, currency)}</s>}
    </span>
  );
}
