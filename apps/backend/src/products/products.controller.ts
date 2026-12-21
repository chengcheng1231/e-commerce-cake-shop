import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import type {
  ProductDetailResponse,
  ProductListResponse,
} from '@cake-shop/shared';
import { ProductsService } from './products.service.js';

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  findAll(): Promise<ProductListResponse> {
    return this.productsService.findAll();
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ProductDetailResponse> {
    return this.productsService.findOne(id);
  }
}
