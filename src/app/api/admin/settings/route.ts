import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiRoute, clientIp, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';
import { saveSetting } from '@/lib/settings';

const schema = z.object({
  store: z.object({
    name: z.string().trim().min(1).max(40), tagline: z.string().trim().max(120), accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Couleur au format #RRGGBB.'),
    logo_url: z.string().trim().max(600).refine((s) => s === '' || /^https:\/\//.test(s) || /^\/api\/media\/\d+$/.test(s), 'URL du logo invalide.'),
    contact_email: z.string().trim().max(160).refine((s) => s === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s), 'E-mail de contact invalide.'),
    support_hours: z.string().trim().max(120), currency: z.string().regex(/^[A-Z]{3}$/, 'Code devise ISO (ex. XOF).'), announcement: z.string().trim().max(200),
  }),
  home: z.object({ spotlight_slug: z.string().max(80), hero_slug: z.string().max(80) }),
  delivery: z.object({ link_ttl_minutes: z.coerce.number().int().min(5).max(1440), max_downloads: z.coerce.number().int().min(1).max(100) }),
  payments: z.object({ test_mode_enabled: z.boolean() }),
  legal: z.object({ cgv: z.string().max(30000), privacy: z.string().max(30000), refund: z.string().max(30000) }),
});

export const PUT = apiRoute(async (req) => {
  const a = await requireAdmin();
  const d = schema.parse(await readJson(req));
  for (const k of Object.keys(d) as (keyof typeof d)[]) await saveSetting(k, d[k] as never);
  await logActivity(a.id, 'settings_update', '', clientIp(req));
  return NextResponse.json({ ok: true });
});
