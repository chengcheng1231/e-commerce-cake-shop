import {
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
