import { categoryIdPipe } from '../common/pipes/id-param.pipe.js';
import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { CategoryListResponse, CategoryResponse } from '@cake-shop/shared';
import {
  createCategorySchema,
  updateCategorySchema,
} from '@cake-shop/shared/schemas/category';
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

  @Post()
  create(@Body() body: unknown): Promise<CategoryResponse> {
    const result = createCategorySchema.safeParse(body);
    if (!result.success) {
      const { issues } = result.error;
      if (issues.some((issue) => issue.code === 'invalid_type')) {
        throw new BadRequestException(ERROR_MESSAGES.category.missingFields);
      }
      throw new BadRequestException(
        issues[0].path[0] === 'name'
          ? ERROR_MESSAGES.category.invalidName
          : ERROR_MESSAGES.category.invalidSlug,
      );
    }
    return this.categoriesService.create(result.data);
  }

  @Patch(':id')
  update(
    @Param('id', categoryIdPipe) id: number,
    @Body() body: unknown,
  ): Promise<CategoryResponse> {
    const result = updateCategorySchema.safeParse(body);
    if (!result.success) {
      const field = result.error.issues[0].path[0];
      if (field === 'name')
        throw new BadRequestException(ERROR_MESSAGES.category.invalidName);
      if (field === 'slug')
        throw new BadRequestException(ERROR_MESSAGES.category.invalidSlug);
      throw new BadRequestException(ERROR_MESSAGES.category.emptyUpdate);
    }
    return this.categoriesService.update(id, result.data);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', categoryIdPipe) id: number): Promise<void> {
    return this.categoriesService.remove(id);
  }
}
