/* eslint-disable @next/next/no-img-element */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="relative grid min-h-[100svh] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src="https://images.unsplash.com/photo-1658713981308-e4bdbead0525?auto=format&fit=crop&w=1400&q=80" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink/30 via-ink/60 to-ink" />
        <div className="absolute bottom-16 left-12 max-w-sm">
          <p className="eyebrow">Espace joueur</p>
          <p className="mt-3 font-display text-4xl font-bold uppercase leading-tight">Vos clés, vos téléchargements, au même endroit.</p>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 pb-16 pt-28">
        <div className="w-full max-w-md animate-rise">
          <h1 className="font-display text-3xl font-bold uppercase">{title}</h1>
          <p className="mb-8 mt-2 text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
