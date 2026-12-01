import type { ProductFormValue } from '@/components/admin/ProductForm';

export const EMPTY_PRODUCT: ProductFormValue = {
  slug: '', title: '', tagline: '', description: '', publisher: '', developer: '', release_date: '', release_status: '', product_type: 'key',
  platforms: [], categories: [], region: '', languages: '', compatibility: '',
  delivery_info: "Livraison automatique dès la confirmation du paiement : la clé apparaît sur la page de confirmation, dans l'espace client et dans l'e-mail de livraison.",
  refund_info: 'Une clé révélée ou activée ne peut pas être remboursée, sauf clé invalide (voir la politique de remboursement).',
  price: '', sale_price: '', sale_ends_at: '', max_per_order: '3', cover_url: '', hero_url: '', images: [],
  is_active: true, is_featured: false, is_demo: false, rights_confirmed: false, sort: '100',
};

const localDT = (d: string | null) => {
  if (!d) return '';
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function toFormValue(r: Record<string, unknown>, images: string[]): ProductFormValue {
  return {
    slug: String(r.slug), title: String(r.title), tagline: String(r.tagline), description: String(r.description), publisher: String(r.publisher), developer: String(r.developer),
    release_date: r.release_date ? new Date(r.release_date as string).toISOString().slice(0, 10) : '', release_status: String(r.release_status),
    product_type: r.product_type as 'key' | 'download', platforms: r.platforms as string[], categories: r.categories as string[],
    region: String(r.region), languages: String(r.languages), compatibility: String(r.compatibility), delivery_info: String(r.delivery_info), refund_info: String(r.refund_info),
    price: String(Number(r.price)), sale_price: r.sale_price === null ? '' : String(Number(r.sale_price)), sale_ends_at: localDT(r.sale_ends_at as string | null),
    max_per_order: String(r.max_per_order), cover_url: String(r.cover_url), hero_url: String(r.hero_url), images,
    is_active: Boolean(r.is_active), is_featured: Boolean(r.is_featured), is_demo: Boolean(r.is_demo), rights_confirmed: Boolean(r.rights_confirmed), sort: String(r.sort),
  };
}
