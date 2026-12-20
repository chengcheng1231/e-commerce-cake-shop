export interface Category {
  id: number;
  name: string;
  slug: string;
}

export interface CreateCategoryRequest {
  name: string;
  slug: string;
}

export interface UpdateCategoryRequest {
  name?: string;
  slug?: string;
}

export type CategoryListResponse = Category[];
export type CategoryResponse = Category;
