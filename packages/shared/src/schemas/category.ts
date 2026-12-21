import { z } from "zod";
import {
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_SLUG_MAX_LENGTH,
} from "@cake-shop/shared/constants/category";

export const categoryIdSchema = z.int32().positive();

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .refine((name) => !name.includes("\0") && Array.from(name).length <= CATEGORY_NAME_MAX_LENGTH),
  slug: z
    .string()
    .trim()
    .max(CATEGORY_SLUG_MAX_LENGTH)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine(({ name, slug }) => name !== undefined || slug !== undefined);

export type CreateCategoryRequest = z.infer<typeof createCategorySchema>;
export type UpdateCategoryRequest = z.infer<typeof updateCategorySchema>;
