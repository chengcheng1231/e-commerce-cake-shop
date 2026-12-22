import {
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_OPTION_NAME_MAX_LENGTH,
} from '@cake-shop/shared/constants/product';
import { sql } from 'drizzle-orm';
import {
  pgTable,
  integer,
  varchar,
  text,
  boolean,
  check,
  index,
} from 'drizzle-orm/pg-core';
import { categories } from './categories.schema.js';

export const products = pgTable('products', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id),
  name: varchar('name', { length: PRODUCT_NAME_MAX_LENGTH }).notNull(),
  description: text('description').notNull(),
  isActive: boolean('is_active').notNull().default(false),
});

export const productImages = pgTable(
  'product_images',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    objectKey: text('object_key').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (table) => [
    index('product_images_product_id_idx').on(table.productId),
    check('product_images_sort_order_check', sql`${table.sortOrder} >= 0`),
  ],
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: PRODUCT_OPTION_NAME_MAX_LENGTH }).notNull(),
    // Prices are stored in cents (AUD).
    price: integer('price').notNull(),
  },
  (table) => [
    index('product_variants_product_id_idx').on(table.productId),
    check('product_variants_price_check', sql`${table.price} >= 0`),
  ],
);

export const productOptionGroups = pgTable(
  'product_option_groups',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    productId: integer('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: PRODUCT_OPTION_NAME_MAX_LENGTH }).notNull(),
    minSelections: integer('min_selections').notNull().default(0),
    maxSelections: integer('max_selections').notNull().default(1),
  },
  (table) => [
    index('product_option_groups_product_id_idx').on(table.productId),
    check(
      'product_option_groups_selection_check',
      sql`${table.minSelections} >= 0 AND ${table.maxSelections} >= 1 AND ${table.maxSelections} >= ${table.minSelections}`,
    ),
  ],
);

export const productOptionValues = pgTable(
  'product_option_values',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    groupId: integer('group_id')
      .notNull()
      .references(() => productOptionGroups.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: PRODUCT_OPTION_NAME_MAX_LENGTH }).notNull(),
    // Additional price in cents (AUD).
    extraPrice: integer('extra_price').notNull().default(0),
  },
  (table) => [
    index('product_option_values_group_id_idx').on(table.groupId),
    check(
      'product_option_values_extra_price_check',
      sql`${table.extraPrice} >= 0`,
    ),
  ],
);
