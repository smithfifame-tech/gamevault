'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const [i, setI] = useState(0);
  if (!images.length) return null;
  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/[0.07] bg-panel">
        {images.map((src, k) => (
          <img key={src} src={src} alt={`${title} — visuel ${k + 1}`} loading={k === 0 ? 'eager' : 'lazy'}
            className={`absolute inset-0 h-full w-full object-cover transition duration-700 ${k === i ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`} />
        ))}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-none">
          {images.map((src, k) => (
            <button key={src} onClick={() => setI(k)} aria-label={`Afficher le visuel ${k + 1}`} aria-current={k === i}
              className={`relative h-16 w-28 shrink-0 overflow-hidden rounded-lg border transition ${k === i ? 'border-accent' : 'border-white/10 opacity-60 hover:opacity-100'}`}>
              <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
