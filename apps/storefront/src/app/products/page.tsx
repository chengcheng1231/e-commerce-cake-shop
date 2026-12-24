import type { Metadata } from 'next';
import { loadCatalog } from '../../catalog-api';
import { en } from '../../locales/en';
import { ProductList } from './ProductList';
import '../catalog.css';

export const metadata: Metadata = {
  title: `${en.products} | ${en.title}`,
  description: en.catalogDescription,
};

export default async function Products() {
  const { products, categories } = await loadCatalog();
  return (
    <main className="catalog">
      <h1>{en.products}</h1>
      <ProductList products={products} categories={categories} />
    </main>
  );
}
