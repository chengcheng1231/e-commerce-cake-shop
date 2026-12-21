import { Controller, Get } from '@nestjs/common';
import type { CategoryListResponse } from '@cake-shop/shared';
import { CategoriesService } from './categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  findAll(): Promise<CategoryListResponse> {
    return this.categoriesService.findAll();
  }
}
