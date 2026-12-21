import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { AdminCategoriesController } from './admin-categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { AuthModule } from '../auth/auth.module.js';
import { CategoriesController } from './categories.controller.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [AdminCategoriesController, CategoriesController],
  providers: [CategoriesService],
})
export class CategoriesModule {}
