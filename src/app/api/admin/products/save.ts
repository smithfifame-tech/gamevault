import 'server-only';
import { db, textArray, type Sql } from '@/lib/db';
import { HttpError } from '@/lib/security';
import type { ProductInput } from './schema';

export async function saveProduct(p: ProductInput, id?: number) {
  return db().begin(async (sql: Sql) => {
    const dup = await sql`select 1 from products where slug = ${p.slug} and id <> ${id ?? 0}`;
    if (dup.length) throw new HttpError(409, 'Cet identifiant URL est déjà utilisé par un autre produit.');
    const values = {
      slug: p.slug, title: p.title, tagline: p.tagline, description: p.description, publisher: p.publisher, developer: p.developer,
      release_date: p.release_date, release_status: p.release_status, product_type: p.product_type, region: p.region, languages: p.languages, compatibility: p.compatibility, delivery_info: p.delivery_info,
      refund_info: p.refund_info, price: p.price, sale_price: p.sale_price, sale_ends_at: p.sale_ends_at, max_per_order: p.max_per_order,
      cover_url: p.cover_url, hero_url: p.hero_url, is_active: p.is_active, is_featured: p.is_featured, is_demo: p.is_demo,
      rights_confirmed: p.rights_confirmed, sort: p.sort,
    };
    let pid = id;
    if (pid) {
      const r = await sql`update products set ${sql(values)}, updated_at = now() where id = ${pid} returning id`;
      if (!r.length) throw new HttpError(404, 'Produit introuvable.');
    } else {
      const [r] = await sql<{ id: number }[]>`insert into products ${sql(values)} returning id`;
      pid = Number(r.id);
    }
    await sql`update products set platforms = ${textArray(p.platforms)}::text[], categories = ${textArray(p.categories)}::text[] where id = ${pid}`;
    await sql`delete from product_images where product_id = ${pid}`;
    for (const [i, u] of p.images.entries()) {
      await sql`insert into product_images (product_id, url, alt, sort) values (${pid}, ${u}, ${p.title}, ${i})`;
    }
    return pid;
  });
}
