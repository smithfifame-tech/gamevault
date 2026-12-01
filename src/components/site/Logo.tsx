/* eslint-disable @next/next/no-img-element */
export function Logo({ name, logoUrl, className = '' }: { name: string; logoUrl?: string; className?: string }) {
  if (logoUrl) return <img src={logoUrl} alt={name} className={`h-8 w-auto ${className}`} />;
  return (
    <span className={`group inline-flex items-center gap-2.5 ${className}`}>
      <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-accent shadow-glow transition-transform duration-500 group-hover:rotate-[135deg]">
        <span className="h-3 w-3 rotate-45 bg-ink" />
      </span>
      <span className="font-display text-lg font-bold uppercase tracking-[0.32em]">{name}</span>
    </span>
  );
}
