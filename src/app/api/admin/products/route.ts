import { NextResponse } from 'next/server';
import { apiRoute, clientIp, readJson } from '@/lib/security';
import { requireAdmin, logActivity } from '@/lib/auth';
import { productSchema } from './schema';
import { saveProduct } from './save';

export const POST = apiRoute(async (req) => {
  const a = await requireAdmin();
  const p = productSchema.parse(await readJson(req));
  const id = await saveProduct(p);
  await logActivity(a.id, 'product_create', `${id} ${p.title}`, clientIp(req));
  return NextResponse.json({ ok: true, id });
});
