'use client';
import { useState } from 'react';
import { Star } from 'lucide-react';
import { api } from '@/lib/client';

export function ReviewForm({ productId }: { productId: number }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle');
  const [err, setErr] = useState('');
  if (state === 'done') return <p className="text-sm text-emerald-300">Merci ! Votre avis sera publié après modération.</p>;
  return (
    <form className="card space-y-3 p-5" onSubmit={async (e) => {
      e.preventDefault(); setState('busy'); setErr('');
      try { await api('/api/reviews', { body: { productId, rating, comment } }); setState('done'); } catch (x) { setErr((x as Error).message); setState('idle'); }
    }}>
      <p className="font-display font-semibold uppercase">Donner mon avis</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Note">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className="text-accent">
            <Star className={`h-6 w-6 ${n <= rating ? 'fill-current' : 'opacity-30'}`} />
          </button>
        ))}
      </div>
      <label htmlFor="rv" className="sr-only">Votre avis</label>
      <textarea id="rv" required minLength={5} maxLength={1500} rows={3} value={comment} onChange={(e) => setComment(e.target.value)} className="field" placeholder="Votre expérience avec ce jeu…" />
      {err && <p className="text-sm text-red-300">{err}</p>}
      <button disabled={state === 'busy'} className="btn-primary btn-sm">Publier</button>
    </form>
  );
}
