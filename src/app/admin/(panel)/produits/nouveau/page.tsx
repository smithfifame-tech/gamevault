import Link from 'next/link';
import { ProductForm } from '@/components/admin/ProductForm';
import { AdminTitle } from '@/components/admin/ui';
import { getCategories, getPlatforms } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { EMPTY_PRODUCT } from '../form-utils';

export default async function NewProduct() {
  const [platforms, categories, s] = await Promise.all([getPlatforms(), getCategories(), getSettings()]);
  return (
    <>
      <AdminTitle title="Ajouter un jeu" sub="Les clés ou fichiers s'ajoutent après le premier enregistrement."><Link href="/admin/produits" className="btn-ghost btn-sm">Retour</Link></AdminTitle>
      <ProductForm initial={EMPTY_PRODUCT} platforms={platforms} categories={categories} currency={s.store.currency} />
    </>
  );
}
