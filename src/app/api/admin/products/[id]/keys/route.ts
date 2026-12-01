import { NextResponse, after } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';
import { encryptKey, keyHash, keyHint, normalizeKey } from '@/lib/vault';
import { processBackorders } from '@/lib/delivery';

type Ctx = { params: Promise<{ id: string }> };

/** Ajout de clés officielles (une par ligne). Chiffrées avant stockage ; doublons refusés. */
export const POST = apiRoute<Ctx>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const d = z.object({ platform: z.string().max(40), keys: z.string().max(200_000), isTest: z.boolean().default(false) }).parse(await readJson(req));
  const [p] = await db()<{ platforms: string[]; product_type: string; title: string }[]>`select platforms, product_type, title from products where id = ${id}`;
  if (!p) throw new HttpError(404, 'Produit introuvable.');
  if (p.product_type !== 'key') throw new HttpError(422, 'Ce produit est livré par fichier, pas par clé.');
  if (!p.platforms.includes(d.platform)) throw new HttpError(422, 'Plateforme non proposée pour ce produit.');
  const lines = [...new Set(d.keys.split(/\r?\n/).map(normalizeKey).filter((k) => k.length >= 4 && k.length <= 200))];
  if (!lines.length) throw new HttpError(422, 'Collez au moins une clé (une par ligne).');
  if (lines.length > 2000) throw new HttpError(422, '2 000 clés maximum par envoi.');
  let added = 0;
  for (const k of lines) {
    const r = await db()`insert into license_keys (product_id, platform, key_ciphertext, key_hash, key_hint, is_test)
                         values (${id}, ${d.platform}, ${encryptKey(k)}, ${keyHash(k)}, ${keyHint(k)}, ${d.isTest})
                         on conflict (product_id, key_hash) do nothing returning id`;
    added += r.length;
  }
  await logActivity(a.id, 'keys_added', `${p.title} ${d.platform} +${added}${d.isTest ? ' (test)' : ''}`, clientIp(req));
  after(() => processBackorders(id).catch((e) => console.error('[backorders]', (e as Error).message)));
  return NextResponse.json({ ok: true, added, duplicates: lines.length - added });
});
