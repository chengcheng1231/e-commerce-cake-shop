import type { Category } from "./category.js";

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

export interface ProductImageInput {
  imageUrl: string;
  sortOrder: number;
}

export interface ProductVariantInput {
  name: string;
  /** Price in AUD cents. */
  price: number;
}

export interface ProductOptionValueInput {
  name: string;
  /** Additional price in AUD cents. */
  extraPrice: number;
}

export interface ProductOptionGroupInput {
  name: string;
  minSelections: number;
  maxSelections: number;
  values: ProductOptionValueInput[];
}

export interface ProductImage extends ProductImageInput {
  id: number;
}

export interface ProductVariant extends ProductVariantInput {
  id: number;
}

export interface ProductOptionValue extends ProductOptionValueInput {
  id: number;
}

export interface ProductOptionGroup
  extends Omit<ProductOptionGroupInput, "values"> {
  id: number;
  values: ProductOptionValue[];
}

export interface ProductDetail {
  id: number;
  name: string;
  description: string;
  category: Category;
  images: ProductImage[];
  variants: ProductVariant[];
  optionGroups: ProductOptionGroup[];
}

export interface AdminProductListItem extends ProductListItem {
  isActive: boolean;
}

export interface AdminProductDetail extends ProductDetail {
  isActive: boolean;
}

export interface CreateProductRequest {
  categoryId: number;
  name: string;
  description: string;
  isActive: boolean;
  images: ProductImageInput[];
  variants: ProductVariantInput[];
  optionGroups: ProductOptionGroupInput[];
}

export interface UpdateProductRequest {
  categoryId?: number;
  name?: string;
  description?: string;
  isActive?: boolean;
  images?: (ProductImageInput & { id?: number })[];
  variants?: (ProductVariantInput & { id?: number })[];
  optionGroups?: (Omit<ProductOptionGroupInput, "values"> & {
    id?: number;
    values: (ProductOptionValueInput & { id?: number })[];
  })[];
}

export type ProductListResponse = ProductListItem[];
export type ProductDetailResponse = ProductDetail;
export type AdminProductListResponse = AdminProductListItem[];
export type AdminProductDetailResponse = AdminProductDetail;
