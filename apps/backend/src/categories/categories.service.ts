import { Injectable } from '@nestjs/common';
import type { CategoryListResponse } from '@cake-shop/shared';
import { asc } from 'drizzle-orm';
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
}
