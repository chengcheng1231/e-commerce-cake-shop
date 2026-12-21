import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { ProductsService } from './products.service.js';
import { ProductsController } from './products.controller.js';
import { AdminProductsController } from './admin-products.controller.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  providers: [ProductsService],
  controllers: [ProductsController, AdminProductsController],
})
export class ProductsModule {}
