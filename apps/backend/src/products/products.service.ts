import { Injectable } from '@nestjs/common';
import type { ProductListItem } from '@cake-shop/shared';
import { DatabaseService } from '../database/database.service.js';
import { asc, eq, max, min } from 'drizzle-orm';
import {
  products,
  categories,
  productImages,
  productVariants,
} from '../database/schema/index.js';

@Injectable()
export class ProductsService {
  constructor(private readonly databaseService: DatabaseService) {}

  async findAll(): Promise<ProductListItem[]> {
    const db = this.databaseService.db;

    const mainImage = db
      .select({
        productId: productImages.productId,
        imageUrl: productImages.imageUrl,
      })
      .from(productImages)
      .where(eq(productImages.productId, products.id))
      .orderBy(asc(productImages.sortOrder), asc(productImages.id))
      .limit(1)
      .as('main_image');

    const prices = db
      .select({
        productId: productVariants.productId,
        minPrice: min(productVariants.price).as('min_price'),
        maxPrice: max(productVariants.price).as('max_price'),
      })
      .from(productVariants)
      .groupBy(productVariants.productId)
      .as('prices');

    return db
      .select({
        id: products.id,
        name: products.name,
        description: products.description,
        category: {
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
        },
        imageUrl: mainImage.imageUrl,
        minPrice: prices.minPrice,
        maxPrice: prices.maxPrice,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .leftJoinLateral(mainImage, eq(mainImage.productId, products.id))
      .leftJoin(prices, eq(prices.productId, products.id))
      .where(eq(products.isActive, true))
      .orderBy(asc(products.id));
  }
}
