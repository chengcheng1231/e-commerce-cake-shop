import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateProductRequest,
  AdminProductListResponse,
  AdminProductDetailResponse,
  ProductOptionGroup,
  ProductListResponse,
  ProductDetailResponse,
} from '@cake-shop/shared';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service.js';
import { and, asc, eq, max, min } from 'drizzle-orm';
import {
  products,
  categories,
  productImages,
  productVariants,
  productOptionGroups,
  productOptionValues,
} from '../database/schema/index.js';

@Injectable()
export class ProductsService {
  private readonly imageBaseUrl: string;

  constructor(
    private readonly databaseService: DatabaseService,
    config: ConfigService,
  ) {
    const base = config.get<string>('IMAGE_BASE_URL')?.trim();
    if (!base && config.get('NODE_ENV') === 'production') {
      throw new Error('IMAGE_BASE_URL is required in production');
    }
    if (base) {
      const url = new URL(base);
      if (
        !['https:', 'http:'].includes(url.protocol) ||
        url.search ||
        url.hash ||
        url.username ||
        url.password
      ) {
        throw new Error(
          'IMAGE_BASE_URL must be a public HTTP(S) URL without credentials, query or fragment',
        );
      }
    }
    this.imageBaseUrl = base?.replace(/\/+$/, '') ?? '';
  }

  private imageUrl(key: string): string {
    if (this.imageBaseUrl) return `${this.imageBaseUrl}/${key}`;
    // Development preview until a public image origin is configured.
    return 'https://placehold.co/800x800?text=Cake';
  }

  create(input: CreateProductRequest): Promise<AdminProductDetailResponse> {
    const { images, variants, optionGroups, ...product } = input;
    return this.databaseService.db.transaction(async (tx) => {
      // Keep the category available until the product is committed.
      const [category] = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.id, product.categoryId))
        .for('key share');
      if (!category)
        throw new NotFoundException(ERROR_MESSAGES.category.notFound);

      const [{ id: productId }] = await tx
        .insert(products)
        .values(product)
        .returning({ id: products.id });
      if (images.length) {
        await tx
          .insert(productImages)
          .values(images.map((image) => ({ ...image, productId })));
      }
      if (variants.length) {
        await tx
          .insert(productVariants)
          .values(variants.map((variant) => ({ ...variant, productId })));
      }
      for (const { values, ...group } of optionGroups) {
        const [{ id: groupId }] = await tx
          .insert(productOptionGroups)
          .values({ ...group, productId })
          .returning({ id: productOptionGroups.id });
        if (values.length) {
          await tx
            .insert(productOptionValues)
            .values(values.map((value) => ({ ...value, groupId })));
        }
      }
      // Read back the same shape and ordering as GET before committing.
      return this.readProductDetail(tx, productId, false);
    });
  }

  async findAll(): Promise<ProductListResponse> {
    const rows = await this.listProducts(true);
    return rows.map(({ isActive: _isActive, ...product }) => product);
  }

  findAllAdmin(): Promise<AdminProductListResponse> {
    return this.listProducts(false);
  }

  findOneAdmin(id: number): Promise<AdminProductDetailResponse> {
    return this.findProductDetail(id, false);
  }

  async findOne(id: number): Promise<ProductDetailResponse> {
    const { isActive: _isActive, ...product } = await this.findProductDetail(
      id,
      true,
    );
    return product;
  }

  private async findProductDetail(
    id: number,
    activeOnly: boolean,
  ): Promise<AdminProductDetailResponse> {
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
      throw new BadRequestException(ERROR_MESSAGES.product.invalidId);
    }

    // Read the product and its related records from a consistent database snapshot.
    return this.databaseService.db.transaction(
      (tx) => this.readProductDetail(tx, id, activeOnly),
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    );
  }

  private async readProductDetail(
    tx: Pick<DatabaseService['db'], 'select'>,
    id: number,
    activeOnly: boolean,
  ): Promise<AdminProductDetailResponse> {
    const [product] = await tx
      .select({
        id: products.id,
        name: products.name,
        description: products.description,
        isActive: products.isActive,
        category: {
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
        },
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(
        and(
          eq(products.id, id),
          activeOnly ? eq(products.isActive, true) : undefined,
        ),
      );

    if (!product) {
      throw new NotFoundException(ERROR_MESSAGES.product.notFound);
    }

    // Query each relation separately to avoid multiplying rows across collections.
    const images = await tx
      .select({
        id: productImages.id,
        objectKey: productImages.objectKey,
        sortOrder: productImages.sortOrder,
      })
      .from(productImages)
      .where(eq(productImages.productId, id))
      .orderBy(asc(productImages.sortOrder), asc(productImages.id));

    const variants = await tx
      .select({
        id: productVariants.id,
        name: productVariants.name,
        price: productVariants.price,
      })
      .from(productVariants)
      .where(eq(productVariants.productId, id))
      .orderBy(asc(productVariants.id));

    const rows = await tx
      .select({
        group: {
          id: productOptionGroups.id,
          name: productOptionGroups.name,
          minSelections: productOptionGroups.minSelections,
          maxSelections: productOptionGroups.maxSelections,
        },
        value: {
          id: productOptionValues.id,
          name: productOptionValues.name,
          extraPrice: productOptionValues.extraPrice,
        },
      })
      .from(productOptionGroups)
      .leftJoin(
        productOptionValues,
        eq(productOptionValues.groupId, productOptionGroups.id),
      )
      .where(eq(productOptionGroups.productId, id))
      .orderBy(asc(productOptionGroups.id), asc(productOptionValues.id));

    // Group option values by their parent group, including groups without values.
    const optionGroups = new Map<number, ProductOptionGroup>();
    for (const row of rows) {
      const group = optionGroups.get(row.group.id) ?? {
        ...row.group,
        values: [],
      };
      if (row.value) {
        group.values.push(row.value);
      }
      optionGroups.set(group.id, group);
    }

    return {
      ...product,
      images: images.map(({ objectKey, ...image }) => ({
        ...image,
        imageUrl: this.imageUrl(objectKey),
      })),
      variants,
      optionGroups: [...optionGroups.values()],
    };
  }

  private async listProducts(
    activeOnly: boolean,
  ): Promise<AdminProductListResponse> {
    const db = this.databaseService.db;

    const mainImage = db
      .select({
        productId: productImages.productId,
        objectKey: productImages.objectKey,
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

    const rows = await db
      .select({
        id: products.id,
        name: products.name,
        description: products.description,
        isActive: products.isActive,
        category: {
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
        },
        objectKey: mainImage.objectKey,
        minPrice: prices.minPrice,
        maxPrice: prices.maxPrice,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .leftJoinLateral(mainImage, eq(mainImage.productId, products.id))
      .leftJoin(prices, eq(prices.productId, products.id))
      .where(activeOnly ? eq(products.isActive, true) : undefined)
      .orderBy(asc(products.id));
    return rows.map(({ objectKey, ...product }) => ({
      ...product,
      imageUrl: objectKey ? this.imageUrl(objectKey) : null,
    }));
  }
}
