import type {
  AdminProductDetail,
  AdminProductListItem,
  Category,
} from '@cake-shop/shared'

export const category: Category = { id: 5, name: 'Cakes', slug: 'cakes' }
export const other: Category = { id: 6, name: 'Cupcakes', slug: 'cupcakes' }
export const product: AdminProductDetail = {
  id: 15,
  category,
  name: 'Chocolate Cake',
  description: 'Sponge',
  isActive: true,
  images: [
    { id: 8, imageUrl: 'https://example.com/a.webp', sortOrder: 0 },
    { id: 9, imageUrl: 'https://example.com/b.webp', sortOrder: 1 },
  ],
  variants: [{ id: 10, name: 'Small', price: 7000 }],
  optionGroups: [
    {
      id: 11,
      name: 'Extras',
      minSelections: 0,
      maxSelections: 1,
      values: [{ id: 12, name: 'Plaque', extraPrice: 500 }],
    },
  ],
}
export const item: AdminProductListItem = {
  id: product.id,
  name: product.name,
  category,
  description: product.description,
  isActive: true,
  minPrice: 7000,
  maxPrice: 7000,
  imageUrl: product.images[0].imageUrl,
}
