import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CategoryListResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '@cake-shop/shared';
import { asc, DrizzleQueryError, eq } from 'drizzle-orm';
import { DatabaseError } from 'pg';
import { DatabaseService } from '../database/database.service.js';
import { categories } from '../database/schema/index.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly databaseService: DatabaseService) {}

  async findAll(): Promise<CategoryListResponse> {
    return this.databaseService.db
      .select()
      .from(categories)
      .orderBy(asc(categories.id));
  }

  async create(body: CreateCategoryRequest): Promise<CategoryResponse> {
    const [category] = await this.databaseService.db
      .insert(categories)
      .values({ name: body.name, slug: body.slug })
      .onConflictDoNothing({ target: categories.slug })
      .returning();

    if (!category) {
      throw new ConflictException(ERROR_MESSAGES.category.slugConflict);
    }

    return category;
  }

  async update(
    id: number,
    changes: UpdateCategoryRequest,
  ): Promise<CategoryResponse> {
    try {
      const [category] = await this.databaseService.db
        .update(categories)
        .set(changes)
        .where(eq(categories.id, id))
        .returning();

      if (!category) {
        throw new NotFoundException(ERROR_MESSAGES.category.notFound);
      }

      return category;
    } catch (error) {
      // PostgreSQL enforces slug uniqueness even when requests run concurrently.
      if (
        error instanceof DrizzleQueryError &&
        error.cause instanceof DatabaseError &&
        error.cause.code === '23505' &&
        error.cause.constraint === 'categories_slug_unique'
      ) {
        throw new ConflictException(ERROR_MESSAGES.category.slugConflict);
      }
      throw error;
    }
  }

  async remove(id: number): Promise<void> {
    try {
      const [category] = await this.databaseService.db
        .delete(categories)
        .where(eq(categories.id, id))
        .returning({ id: categories.id });

      if (!category) {
        throw new NotFoundException(ERROR_MESSAGES.category.notFound);
      }
    } catch (error) {
      // Preserve products that still reference this category.
      if (
        error instanceof DrizzleQueryError &&
        error.cause instanceof DatabaseError &&
        error.cause.code === '23503' &&
        error.cause.constraint === 'products_category_id_categories_id_fk'
      ) {
        throw new ConflictException(ERROR_MESSAGES.category.inUse);
      }
      throw error;
    }
  }
}
