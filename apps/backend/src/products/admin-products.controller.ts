import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AdminProductListResponse } from '@cake-shop/shared';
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
}
