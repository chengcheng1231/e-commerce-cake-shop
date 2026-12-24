import { productIdPipe } from '../common/pipes/id-param.pipe.js';
import { Controller, Get, Param } from '@nestjs/common';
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
    @Param('id', productIdPipe) id: number,
  ): Promise<ProductDetailResponse> {
    return this.productsService.findOne(id);
  }
}
