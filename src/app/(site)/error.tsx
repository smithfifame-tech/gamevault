'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x grid min-h-[70vh] place-items-center pt-24 text-center">
      <div>
        <h1 className="font-display text-2xl font-bold uppercase">Un incident est survenu</h1>
        <p className="mt-2 text-muted">Merci de réessayer dans un instant.</p>
        <button onClick={reset} className="btn-primary mt-6">Réessayer</button>
      </div>
    </div>
  );
}
