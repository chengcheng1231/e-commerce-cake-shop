import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type {
  CategoryListResponse,
  CategoryResponse,
  CreateCategoryRequest,
  UpdateCategoryRequest,
} from '@cake-shop/shared';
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
  create(@Body() body: CreateCategoryRequest): Promise<CategoryResponse> {
    if (typeof body?.name !== 'string' || typeof body?.slug !== 'string') {
      throw new BadRequestException('Name and slug are required');
    }

    return this.categoriesService.create({
      name: this.validateName(body.name),
      slug: this.validateSlug(body.slug),
    });
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCategoryRequest,
  ): Promise<CategoryResponse> {
    this.validateId(id);

    const changes: UpdateCategoryRequest = {};
    if (body?.name !== undefined) {
      changes.name = this.validateName(body.name);
    }
    if (body?.slug !== undefined) {
      changes.slug = this.validateSlug(body.slug);
    }
    if (changes.name === undefined && changes.slug === undefined) {
      throw new BadRequestException('At least one category field is required');
    }

    return this.categoriesService.update(id, changes);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    this.validateId(id);
    return this.categoriesService.remove(id);
  }

  private validateId(id: number): void {
    if (id < 1 || id > 2147483647) {
      throw new BadRequestException('Invalid category ID');
    }
  }

  private validateName(value: unknown): string {
    const name = typeof value === 'string' ? value.trim() : '';
    if (!name || Array.from(name).length > 100 || name.includes('\0')) {
      throw new BadRequestException(
        'Name must be between 1 and 100 characters',
      );
    }
    return name;
  }

  private validateSlug(value: unknown): string {
    const slug = typeof value === 'string' ? value.trim() : '';
    if (slug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new BadRequestException(
        'Slug must contain lowercase letters, numbers, or hyphens and be at most 100 characters',
      );
    }

    return slug;
  }
}
