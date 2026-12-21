import type {
  ProductImageInput,
  ProductOptionGroupInput,
  ProductOptionValueInput,
  ProductVariantInput,
} from "../schemas/product.js";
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

export type ProductListResponse = ProductListItem[];
export type ProductDetailResponse = ProductDetail;
export type AdminProductListResponse = AdminProductListItem[];
export type AdminProductDetailResponse = AdminProductDetail;
