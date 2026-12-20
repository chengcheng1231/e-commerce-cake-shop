export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface ProductListItem {
  id: number;
  name: string;
  description: string;
  category: Category;
  imageUrl: string | null;
  /** Minimum variant price in AUD cents. */
  minPrice: number | null;
  /** Maximum variant price in AUD cents. */
  maxPrice: number | null;
}
