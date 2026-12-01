import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-x grid min-h-[70vh] place-items-center pt-24 text-center">
      <div>
        <p className="font-display text-[7rem] font-bold leading-none text-accent/80">404</p>
        <h1 className="mt-2 font-display text-2xl font-bold uppercase">Niveau introuvable</h1>
        <p className="mt-2 text-muted">Cette page n&apos;existe pas ou plus.</p>
        <Link href="/" className="btn-primary mt-6">Retour à l&apos;accueil</Link>
      </div>
    </div>
  );
}
