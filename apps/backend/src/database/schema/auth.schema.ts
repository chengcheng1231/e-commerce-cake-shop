import {
  ADMIN_EMAIL_MAX_LENGTH,
  ADMIN_NAME_MAX_LENGTH,
  ADMIN_GOOGLE_SUB_MAX_LENGTH,
} from '@cake-shop/shared/constants/auth';
import {
  pgTable,
  integer,
  varchar,
  text,
  boolean,
  index,
  uuid,
  timestamp,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  email: varchar('email', { length: ADMIN_EMAIL_MAX_LENGTH })
    .notNull()
    .unique(),
  googleSub: varchar('google_sub', {
    length: ADMIN_GOOGLE_SUB_MAX_LENGTH,
  }).unique(),
  name: varchar('name', { length: ADMIN_NAME_MAX_LENGTH }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    adminUserId: integer('admin_user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('admin_sessions_admin_user_id_idx').on(table.adminUserId),
    index('admin_sessions_expires_at_idx').on(table.expiresAt),
  ],
);
