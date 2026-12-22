import { ERROR_MESSAGES } from '../common/messages/errors.js';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  CreateProductRequest,
  UpdateProductRequest,
  AdminProductListResponse,
  AdminProductDetailResponse,
  ProductOptionGroup,
  ProductListResponse,
  ProductDetailResponse,
} from '@cake-shop/shared';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service.js';
import { and, asc, eq, inArray, max, min } from 'drizzle-orm';
import {
  products,
  categories,
  productImages,
  productVariants,
  productOptionGroups,
  productOptionValues,
} from '../database/schema/index.js';

type Transaction = Parameters<
  Parameters<DatabaseService['db']['transaction']>[0]
>[0];

// Each existing ID must belong to this parent and appear at most once.
function removedIds(
  existing: { id: number }[],
  incoming: { id?: number }[],
  field: string,
) {
  const remaining = new Set(existing.map((row) => row.id));
  for (const { id } of incoming) {
    if (id !== undefined && !remaining.delete(id)) {
      throw new BadRequestException(
        ERROR_MESSAGES.product.invalidRelatedId(field),
      );
    }
  }
  return [...remaining];
}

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
      await this.requireCategory(tx, product.categoryId);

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

  private validateId(id: number) {
    if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
      throw new BadRequestException(ERROR_MESSAGES.product.invalidId);
    }
  }

  private async requireCategory(tx: Transaction, categoryId: number) {
    // Keep the category available until the product is committed.
    const [category] = await tx
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, categoryId))
      .for('key share');
    if (!category)
      throw new NotFoundException(ERROR_MESSAGES.category.notFound);
  }

  // Serialize updates and deletes before touching related records.
  private async lockProduct(tx: Transaction, id: number): Promise<void> {
    const [current] = await tx
      .select({ id: products.id })
      .from(products)
      .where(eq(products.id, id))
      .for('update');
    if (!current) throw new NotFoundException(ERROR_MESSAGES.product.notFound);
  }

  async remove(id: number): Promise<void> {
    this.validateId(id);
    // PostgreSQL deletes dependent rows atomically through the foreign keys.
    const [deleted] = await this.databaseService.db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });
    if (!deleted) throw new NotFoundException(ERROR_MESSAGES.product.notFound);
  }

  update(
    id: number,
    input: UpdateProductRequest,
  ): Promise<AdminProductDetailResponse> {
    this.validateId(id);
    const { images, variants, optionGroups, ...fields } = input;
    return this.databaseService.db.transaction(async (tx) => {
      await this.lockProduct(tx, id);
      if (fields.categoryId !== undefined)
        await this.requireCategory(tx, fields.categoryId);
      if (Object.keys(fields).length)
        await tx.update(products).set(fields).where(eq(products.id, id));

      // Omitted collections stay untouched. An explicit empty array clears one.
      if (images) {
        const existing = await tx
          .select({ id: productImages.id })
          .from(productImages)
          .where(eq(productImages.productId, id));
        const removed = removedIds(
          existing,
          images.filter((image) => 'id' in image),
          'images',
        );
        if (removed.length)
          await tx
            .delete(productImages)
            .where(inArray(productImages.id, removed));
        for (const image of images) {
          if ('id' in image) {
            await tx
              .update(productImages)
              .set({ sortOrder: image.sortOrder, objectKey: image.objectKey })
              .where(eq(productImages.id, image.id));
          } else {
            await tx.insert(productImages).values({ ...image, productId: id });
          }
        }
      }
      if (variants) {
        const existing = await tx
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(eq(productVariants.productId, id));
        const removed = removedIds(existing, variants, 'variants');
        if (removed.length)
          await tx
            .delete(productVariants)
            .where(inArray(productVariants.id, removed));
        for (const { id: variantId, ...variant } of variants) {
          if (variantId)
            await tx
              .update(productVariants)
              .set(variant)
              .where(eq(productVariants.id, variantId));
          else
            await tx
              .insert(productVariants)
              .values({ ...variant, productId: id });
        }
      }
      if (optionGroups) await this.replaceOptionGroups(tx, id, optionGroups);
      return this.readProductDetail(tx, id, false);
    });
  }

  private async replaceOptionGroups(
    tx: Transaction,
    productId: number,
    groups: NonNullable<UpdateProductRequest['optionGroups']>,
  ) {
    const existing = await tx
      .select({ id: productOptionGroups.id })
      .from(productOptionGroups)
      .where(eq(productOptionGroups.productId, productId));
    const removed = removedIds(existing, groups, 'optionGroups');
    if (removed.length) {
      await tx
        .delete(productOptionGroups)
        .where(inArray(productOptionGroups.id, removed));
    }
    for (const { id, values, ...group } of groups) {
      let groupId: number;
      if (id) {
        groupId = id;
        await tx
          .update(productOptionGroups)
          .set(group)
          .where(eq(productOptionGroups.id, id));
      } else {
        const [created] = await tx
          .insert(productOptionGroups)
          .values({ ...group, productId })
          .returning({ id: productOptionGroups.id });
        groupId = created.id;
      }
      const previous = id
        ? await tx
            .select({ id: productOptionValues.id })
            .from(productOptionValues)
            .where(eq(productOptionValues.groupId, groupId))
        : [];
      const deleted = removedIds(previous, values, 'optionGroups.values');
      if (deleted.length)
        await tx
          .delete(productOptionValues)
          .where(inArray(productOptionValues.id, deleted));
      for (const { id: valueId, ...value } of values) {
        if (valueId)
          await tx
            .update(productOptionValues)
            .set(value)
            .where(eq(productOptionValues.id, valueId));
        else await tx.insert(productOptionValues).values({ ...value, groupId });
      }
    }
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
    this.validateId(id);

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
