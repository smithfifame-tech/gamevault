import 'server-only';
import { cache } from 'react';
import { db } from './db';

export interface StoreSettings {
  name: string; tagline: string; logo_url: string; accent: string; contact_email: string;
  support_hours: string; currency: string; announcement: string;
}
export interface Settings {
  store: StoreSettings;
  home: { spotlight_slug: string; hero_slug: string };
  delivery: { link_ttl_minutes: number; max_downloads: number };
  payments: { test_mode_enabled: boolean };
  legal: { cgv: string; privacy: string; refund: string };
}

export const DEFAULT_SETTINGS: Settings = {
  store: {
    name: 'GAMEVAULT', tagline: 'Le gaming, sans limites.', logo_url: '', accent: '#E63946',
    contact_email: '', support_hours: '7j/7 — réponse sous 24 h ouvrées', currency: 'XOF', announcement: '',
  },
  home: { spotlight_slug: 'grand-theft-auto-vi', hero_slug: 'grand-theft-auto-vi' },
  delivery: { link_ttl_minutes: 30, max_downloads: 5 },
  payments: { test_mode_enabled: true },
  legal: { cgv: '', privacy: '', refund: '' },
};

/** Réglages de la boutique (une lecture par requête). Valeurs par défaut si la base est indisponible. */
export const getSettings = cache(async (): Promise<Settings> => {
  try {
    const rows = await db()<{ key: string; value: unknown }[]>`select key, value from settings`;
    const out: Settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    for (const r of rows) {
      const k = r.key as keyof Settings;
      if (k in out && r.value && typeof r.value === 'object') {
        (out as unknown as Record<string, unknown>)[k] = { ...(out[k] as object), ...(r.value as object) };
      }
    }
    return out;
  } catch (e) {
    console.error('[settings] lecture impossible', (e as Error).message);
    return DEFAULT_SETTINGS;
  }
});

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  await db()`insert into settings (key, value, updated_at) values (${key}, ${db().json(value as never)}, now())
             on conflict (key) do update set value = excluded.value, updated_at = now()`;
}

export function siteUrl() {
  const url = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
  return url.replace(/\/$/, '');
}

/** Convertit « #E63946 » en « 230 57 70 » pour les variables CSS Tailwind. */
export function hexToRgbTriplet(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return '230 57 70';
  const n = parseInt(m[1], 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}
