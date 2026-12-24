import { z } from "zod";
import { idSchema } from "@cake-shop/shared/schemas/common";
import {
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_OPTION_NAME_MAX_LENGTH,
} from "@cake-shop/shared/constants/product";

const text = z.string().refine((value) => !value.includes("\0"));
const name = (limit: number) =>
  text.trim().min(1).refine((value) => Array.from(value).length <= limit);
const optionName = name(PRODUCT_OPTION_NAME_MAX_LENGTH);
const nonNegativeInteger = z.int32().nonnegative();

const image = z.object({
  objectKey: z
    .string()
    .max(1024)
    .regex(/^products\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*$/, {
      error: "Expected a relative product image key such as products/cake.webp",
    }),
  sortOrder: nonNegativeInteger,
});

const variant = z.object({
  name: optionName,
  /** Price in AUD cents. */
  price: nonNegativeInteger,
});

const optionValue = z.object({
  name: optionName,
  /** Additional price in AUD cents. */
  extraPrice: nonNegativeInteger,
});

const optionGroup = z
  .object({
    name: optionName,
    minSelections: nonNegativeInteger,
    maxSelections: z.int32().positive(),
    values: z.array(optionValue),
  })
  .refine((group) => group.maxSelections >= group.minSelections, {
    path: ["maxSelections"],
  });

export const createProductSchema = z.object({
  categoryId: idSchema,
  name: name(PRODUCT_NAME_MAX_LENGTH),
  description: text,
  isActive: z.boolean(),
  images: z.array(image),
  variants: z.array(variant),
  optionGroups: z.array(optionGroup),
});

export type CreateProductRequest = z.infer<typeof createProductSchema>;
export type ProductImageInput = CreateProductRequest["images"][number];
export type ProductVariantInput = CreateProductRequest["variants"][number];
export type ProductOptionGroupInput = CreateProductRequest["optionGroups"][number];
export type ProductOptionValueInput = ProductOptionGroupInput["values"][number];

const optionalId = { id: idSchema.optional() };

// Existing images can be reordered using the ID returned by the detail API.
const updateImage = z.union([
  image.extend({ id: idSchema, objectKey: image.shape.objectKey.optional() }).strict(),
  image.strict(),
]);

export const updateProductSchema = createProductSchema
  .extend({
    images: z.array(updateImage),
    variants: z.array(variant.extend(optionalId).strict()),
    optionGroups: z.array(
      optionGroup.safeExtend({
        ...optionalId,
        values: z.array(optionValue.extend(optionalId).strict()),
      }).strict(),
    ),
  })
  .partial()
  .strict()
  .refine((input) => Object.keys(input).length > 0, {
    error: "At least one product field is required",
  });

export type UpdateProductRequest = z.infer<typeof updateProductSchema>;
