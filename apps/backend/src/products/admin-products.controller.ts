import { createProductSchema } from '@cake-shop/shared/schemas/product';
import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  BadRequestException,
  Body,
  Post,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import type {
  AdminProductDetailResponse,
  AdminProductListResponse,
} from '@cake-shop/shared';
import { AuthGuard } from '../auth/auth.guard.js';
import { ProductsService } from './products.service.js';

@Controller('admin/products')
@UseGuards(AuthGuard)
export class AdminProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post()
  create(@Body() body: unknown): Promise<AdminProductDetailResponse> {
    const result = createProductSchema.safeParse(body);
    if (!result.success) {
      throw new BadRequestException(
        result.error.issues.map(({ path, message }) =>
          ERROR_MESSAGES.product.invalidField(path.join('.'), message),
        ),
      );
    }
    return this.productsService.create(result.data);
  }

  @Get()
  findAll(): Promise<AdminProductListResponse> {
    return this.productsService.findAllAdmin();
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<AdminProductDetailResponse> {
    return this.productsService.findOneAdmin(id);
  }
}
