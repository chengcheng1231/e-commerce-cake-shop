import {
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_SLUG_MAX_LENGTH,
} from '@cake-shop/shared/constants/category';
import { pgTable, integer, varchar } from 'drizzle-orm/pg-core';

export const categories = pgTable('categories', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  name: varchar('name', { length: CATEGORY_NAME_MAX_LENGTH }).notNull(),
  slug: varchar('slug', { length: CATEGORY_SLUG_MAX_LENGTH })
    .notNull()
    .unique(),
});
