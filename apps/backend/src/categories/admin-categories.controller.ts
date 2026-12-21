import { Controller, Get, UseGuards } from '@nestjs/common';
import type { CategoryListResponse } from '@cake-shop/shared';
import { CategoriesService } from './categories.service.js';
import { AuthGuard } from '../auth/auth.guard.js';

@Controller('admin/categories')
@UseGuards(AuthGuard)
export class AdminCategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll(): Promise<CategoryListResponse> {
    return this.categoriesService.findAll();
  }
}
