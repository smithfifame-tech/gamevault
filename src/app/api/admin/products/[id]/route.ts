import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { apiRoute, clientIp, HttpError, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';
import { productSchema } from '../schema';
import { saveProduct } from '../save';

type Ctx = { params: Promise<{ id: string }> };

export const PUT = apiRoute<Ctx>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const p = productSchema.parse(await readJson(req));
  await saveProduct(p, id);
  await logActivity(a.id, 'product_update', `${id} ${p.title}`, clientIp(req));
  return NextResponse.json({ ok: true, id });
});

/** Suppression : impossible si le produit a déjà été vendu (on le désactive alors pour garder l'historique). */
export const DELETE = apiRoute<Ctx>(async (req, ctx) => {
  const a = await requireAdmin();
  const id = Number((await ctx.params).id);
  const sold = await db()`select 1 from order_items where product_id = ${id} limit 1`;
  if (sold.length) {
    await db()`update products set is_active = false, updated_at = now() where id = ${id}`;
    await logActivity(a.id, 'product_deactivate', String(id), clientIp(req));
    return NextResponse.json({ ok: true, deactivated: true, message: 'Produit déjà commandé : il a été désactivé au lieu d\'être supprimé.' });
  }
  const r = await db()`delete from products where id = ${id} returning id`;
  if (!r.length) throw new HttpError(404, 'Produit introuvable.');
  await logActivity(a.id, 'product_delete', String(id), clientIp(req));
  return NextResponse.json({ ok: true, deleted: true });
});
