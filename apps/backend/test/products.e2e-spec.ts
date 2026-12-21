import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type {
  AdminProductDetailResponse,
  AdminProductListResponse,
  Category,
  ProductListResponse,
} from '@cake-shop/shared';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AuthService } from '../src/auth/auth.service.js';
import { configureApp } from '../src/configure-app.js';
import { DatabaseService } from '../src/database/database.service.js';
import {
  adminUsers,
  categories,
  products,
  productImages,
  productOptionGroups,
  productOptionValues,
  productVariants,
} from '../src/database/schema/index.js';

const ADMIN_ENDPOINT = '/api/admin/products';
const STOREFRONT_ENDPOINT = '/api/products';

describe('Product Catalog (e2e)', () => {
  let app: INestApplication<App>;
  let database: DatabaseService;
  let cookie: string;
  let adminId: number | undefined;
  let category: Category;
  let activeId: number;
  let inactiveId: number;
  const productIds: number[] = [];
  const groupIds: number[] = [];

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    database = module.get(DatabaseService);
    const fixtureId = randomUUID();
    const [admin] = await database.db
      .insert(adminUsers)
      .values({ email: `test-${fixtureId}@example.com`, name: 'Test Admin' })
      .returning({ id: adminUsers.id });
    adminId = admin.id;
    const { sessionToken } = await module
      .get(AuthService)
      .createSession(adminId);
    cookie = `admin_session=${sessionToken}`;
    [category] = await database.db
      .insert(categories)
      .values({
        name: 'Test Product Category',
        slug: `test-product-${fixtureId}`,
      })
      .returning();
    const [active, inactive] = await database.db
      .insert(products)
      .values([
        {
          categoryId: category.id,
          name: 'Active Test Product',
          description: 'Active product',
          isActive: true,
        },
        {
          categoryId: category.id,
          name: 'Inactive Test Product',
          description: 'Inactive product',
          isActive: false,
        },
      ])
      .returning({ id: products.id });
    activeId = active.id;
    inactiveId = inactive.id;
    productIds.push(activeId, inactiveId);
    await database.db.insert(productImages).values([
      {
        productId: activeId,
        imageUrl: 'https://example.com/second.png',
        sortOrder: 2,
      },
      {
        productId: activeId,
        imageUrl: 'https://example.com/first.png',
        sortOrder: 1,
      },
    ]);
    await database.db.insert(productVariants).values([
      { productId: activeId, name: 'Large', price: 12000 },
      { productId: activeId, name: 'Small', price: 7000 },
    ]);
    const [group, emptyGroup] = await database.db
      .insert(productOptionGroups)
      .values([
        {
          productId: activeId,
          name: 'Flavours',
          minSelections: 1,
          maxSelections: 2,
        },
        {
          productId: activeId,
          name: 'Add-ons',
          minSelections: 0,
          maxSelections: 1,
        },
      ])
      .returning({ id: productOptionGroups.id });
    groupIds.push(group.id, emptyGroup.id);
    await database.db.insert(productOptionValues).values([
      { groupId: group.id, name: 'Chocolate', extraPrice: 0 },
      { groupId: group.id, name: 'Vanilla', extraPrice: 500 },
    ]);
  });

  afterAll(async () => {
    try {
      // Clean up only the temporary product catalog fixtures.
      if (groupIds.length > 0) {
        await database.db
          .delete(productOptionValues)
          .where(inArray(productOptionValues.groupId, groupIds));
        await database.db
          .delete(productOptionGroups)
          .where(inArray(productOptionGroups.id, groupIds));
      }
      if (productIds.length > 0) {
        await database.db
          .delete(productImages)
          .where(inArray(productImages.productId, productIds));
        await database.db
          .delete(productVariants)
          .where(inArray(productVariants.productId, productIds));
        await database.db
          .delete(products)
          .where(inArray(products.id, productIds));
      }
      if (category)
        await database.db
          .delete(categories)
          .where(eq(categories.id, category.id));
      if (adminId !== undefined)
        await database.db.delete(adminUsers).where(eq(adminUsers.id, adminId));
    } finally {
      await app?.close();
    }
  });

  // Restrict the admin product list to authenticated administrators.
  it('rejects unauthenticated admin product requests', async () => {
    await request(app.getHttpServer()).get(ADMIN_ENDPOINT).expect(401);
  });

  // Include inactive products and return category, primary image, and variant price range.
  it('lists active and inactive products for administrators', async () => {
    const response = await request(app.getHttpServer())
      .get(ADMIN_ENDPOINT)
      .set('Cookie', cookie)
      .expect(200);
    const list: AdminProductListResponse = response.body;
    expect(list.find((product) => product.id === activeId)).toEqual({
      id: activeId,
      name: 'Active Test Product',
      description: 'Active product',
      category,
      imageUrl: 'https://example.com/first.png',
      minPrice: 7000,
      maxPrice: 12000,
      isActive: true,
    });
    expect(list.find((product) => product.id === inactiveId)).toEqual({
      id: inactiveId,
      name: 'Inactive Test Product',
      description: 'Inactive product',
      category,
      imageUrl: null,
      minPrice: null,
      maxPrice: null,
      isActive: false,
    });
  });

  // Preserve the public response format and exclude unpublished products.
  it('lists only active products on the storefront', async () => {
    const response = await request(app.getHttpServer())
      .get(STOREFRONT_ENDPOINT)
      .expect(200);
    const list: ProductListResponse = response.body;
    const active = list.find((product) => product.id === activeId);
    expect(active).toMatchObject({
      id: activeId,
      category,
      imageUrl: 'https://example.com/first.png',
      minPrice: 7000,
      maxPrice: 12000,
    });
    expect(active).not.toHaveProperty('isActive');
    expect(list.find((product) => product.id === inactiveId)).toBeUndefined();
  });

  // Return all child collections with stable ordering and no duplicate rows.
  it('returns complete product details for administrators', async () => {
    const response = await request(app.getHttpServer())
      .get(`${ADMIN_ENDPOINT}/${activeId}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(response.body).toEqual({
      id: activeId,
      name: 'Active Test Product',
      description: 'Active product',
      isActive: true,
      category,
      images: [
        {
          id: expect.any(Number),
          imageUrl: 'https://example.com/first.png',
          sortOrder: 1,
        },
        {
          id: expect.any(Number),
          imageUrl: 'https://example.com/second.png',
          sortOrder: 2,
        },
      ],
      variants: [
        { id: expect.any(Number), name: 'Large', price: 12000 },
        { id: expect.any(Number), name: 'Small', price: 7000 },
      ],
      optionGroups: [
        {
          id: groupIds[0],
          name: 'Flavours',
          minSelections: 1,
          maxSelections: 2,
          values: [
            { id: expect.any(Number), name: 'Chocolate', extraPrice: 0 },
            { id: expect.any(Number), name: 'Vanilla', extraPrice: 500 },
          ],
        },
        {
          id: groupIds[1],
          name: 'Add-ons',
          minSelections: 0,
          maxSelections: 1,
          values: [],
        },
      ],
    });
  });

  // Administrators can view inactive products with empty child collections.
  it('returns inactive product details with empty arrays', async () => {
    await request(app.getHttpServer())
      .get(`${ADMIN_ENDPOINT}/${inactiveId}`)
      .set('Cookie', cookie)
      .expect(200)
      .expect({
        id: inactiveId,
        name: 'Inactive Test Product',
        description: 'Inactive product',
        isActive: false,
        category,
        images: [],
        variants: [],
        optionGroups: [],
      });
  });

  // Reject unauthorized requests, invalid product IDs and missing products.
  it('validates admin product detail requests', async () => {
    await request(app.getHttpServer())
      .get(`${ADMIN_ENDPOINT}/${activeId}`)
      .expect(401);
    for (const id of ['invalid', '0', '-1', '2147483648']) {
      await request(app.getHttpServer())
        .get(`${ADMIN_ENDPOINT}/${id}`)
        .set('Cookie', cookie)
        .expect(400);
      await request(app.getHttpServer())
        .get(`${STOREFRONT_ENDPOINT}/${id}`)
        .expect(400);
    }
    const [missing] = await database.db
      .insert(products)
      .values({
        categoryId: category.id,
        name: 'Temporary Missing Product',
        description: '',
      })
      .returning({ id: products.id });
    productIds.push(missing.id);
    await database.db.delete(products).where(eq(products.id, missing.id));
    const response = await request(app.getHttpServer())
      .get(`${ADMIN_ENDPOINT}/${missing.id}`)
      .set('Cookie', cookie)
      .expect(404);
    expect(response.body).toMatchObject({
      statusCode: 404,
      message: 'Product not found',
    });
    await request(app.getHttpServer())
      .get(`${STOREFRONT_ENDPOINT}/${missing.id}`)
      .expect(404);
  });

  // Reuse the detail data for active products while omitting the internal status.
  it('returns published product details on the storefront', async () => {
    const adminResponse = await request(app.getHttpServer())
      .get(`${ADMIN_ENDPOINT}/${activeId}`)
      .set('Cookie', cookie)
      .expect(200);
    const adminDetail: AdminProductDetailResponse = adminResponse.body;
    const { isActive: _isActive, ...expected } = adminDetail;
    const response = await request(app.getHttpServer())
      .get(`${STOREFRONT_ENDPOINT}/${activeId}`)
      .expect(200);
    expect(response.body).toEqual(expected);
    expect(response.body).not.toHaveProperty('isActive');
  });

  // Do not expose unpublished product details through the public API.
  it('returns 404 for unpublished products on the storefront', async () => {
    const response = await request(app.getHttpServer())
      .get(`${STOREFRONT_ENDPOINT}/${inactiveId}`)
      .expect(404);
    expect(response.body).toMatchObject({
      statusCode: 404,
      message: 'Product not found',
    });
  });
});
