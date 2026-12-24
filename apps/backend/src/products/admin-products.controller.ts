import { productIdPipe } from '../common/pipes/id-param.pipe.js';
import {
  createProductSchema,
  updateProductSchema,
} from '@cake-shop/shared/schemas/product';
import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  BadRequestException,
  Body,
  Post,
  Patch,
  Controller,
  Delete,
  HttpCode,
  Get,
  Param,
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

  @Patch(':id')
  update(
    @Param('id', productIdPipe) id: number,
    @Body() body: unknown,
  ): Promise<AdminProductDetailResponse> {
    const result = updateProductSchema.safeParse(body);
    if (!result.success) {
      throw new BadRequestException(
        result.error.issues.map(({ path, message }) =>
          ERROR_MESSAGES.product.invalidField(path.join('.'), message),
        ),
      );
    }
    return this.productsService.update(id, result.data);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', productIdPipe) id: number): Promise<void> {
    return this.productsService.remove(id);
  }

  @Get()
  findAll(): Promise<AdminProductListResponse> {
    return this.productsService.findAllAdmin();
  }

  @Get(':id')
  findOne(
    @Param('id', productIdPipe) id: number,
  ): Promise<AdminProductDetailResponse> {
    return this.productsService.findOneAdmin(id);
  }
}
