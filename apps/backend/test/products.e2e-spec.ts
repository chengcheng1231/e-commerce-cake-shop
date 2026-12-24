import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type {
  AdminProductDetailResponse,
  AdminProductListResponse,
  CreateProductRequest,
  Category,
  ProductListResponse,
} from '@cake-shop/shared';
import { randomUUID } from 'node:crypto';
import { eq, inArray } from 'drizzle-orm';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { ProductsService } from '../src/products/products.service.js';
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
    vi.stubEnv('IMAGE_BASE_URL', 'https://example.com/assets/');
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
        objectKey: 'products/second.png',
        sortOrder: 2,
      },
      {
        productId: activeId,
        objectKey: 'products/first.png',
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
      vi.unstubAllEnvs();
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
      imageUrl: 'https://example.com/assets/products/first.png',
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
      imageUrl: 'https://example.com/assets/products/first.png',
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
          imageUrl: 'https://example.com/assets/products/first.png',
          sortOrder: 1,
        },
        {
          id: expect.any(Number),
          imageUrl: 'https://example.com/assets/products/second.png',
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
    for (const id of ['invalid', '01', '0', '-1', '2147483648']) {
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

  function payload(): CreateProductRequest {
    return {
      categoryId: category.id,
      name: 'New cake ' + randomUUID(),
      description: 'Cake',
      isActive: true,
      images: [
        { objectKey: 'products/b.png', sortOrder: 1 },
        { objectKey: 'products/a.png', sortOrder: 0 },
      ],
      variants: [
        { name: 'Small', price: 7000 },
        { name: 'Large', price: 12000 },
      ],
      optionGroups: [
        {
          name: 'Extras',
          minSelections: 0,
          maxSelections: 1,
          values: [{ name: 'Plaque', extraPrice: 500 }],
        },
        {
          name: 'Dietary',
          minSelections: 0,
          maxSelections: 1,
          values: [{ name: 'Nut-free', extraPrice: 0 }],
        },
      ],
    };
  }

  function post(body: object) {
    return request(app.getHttpServer())
      .post(ADMIN_ENDPOINT)
      .set('Cookie', cookie)
      .send(body);
  }

  describe('POST /api/admin/products', () => {
    it('requires an admin session', async () => {
      await request(app.getHttpServer())
        .post(ADMIN_ENDPOINT)
        .send(payload())
        .expect(401);
    });

    it('persists nested records and returns the same detail as GET', async () => {
      const input = payload();
      const response = await post(input).expect(201);
      const created: AdminProductDetailResponse = response.body;
      productIds.push(created.id);
      groupIds.push(...created.optionGroups.map((group) => group.id));
      const stored = await database.db
        .select({ objectKey: productImages.objectKey })
        .from(productImages)
        .where(eq(productImages.productId, created.id))
        .orderBy(productImages.sortOrder);
      expect(stored).toEqual([
        { objectKey: 'products/a.png' },
        { objectKey: 'products/b.png' },
      ]);
      const id = expect.any(Number);
      expect(created).toEqual({
        id,
        category,
        name: input.name,
        description: input.description,
        isActive: true,
        images: input.images.reverse().map(({ objectKey, sortOrder }) => ({
          imageUrl: `https://example.com/assets/${objectKey}`,
          sortOrder,
          id,
        })),
        variants: input.variants.map((variant) => ({ ...variant, id })),
        optionGroups: input.optionGroups.map((group) => ({
          ...group,
          id,
          values: group.values.map((value) => ({ ...value, id })),
        })),
      });
      await request(app.getHttpServer())
        .get(`${ADMIN_ENDPOINT}/${created.id}`)
        .set('Cookie', cookie)
        .expect(200, created);
    });

    it('keeps drafts with empty collections off the storefront', async () => {
      const response = await post({
        ...payload(),
        isActive: false,
        images: [],
        variants: [],
        optionGroups: [],
      }).expect(201);
      const created: AdminProductDetailResponse = response.body;
      productIds.push(created.id);
      expect(created).toMatchObject({
        isActive: false,
        images: [],
        variants: [],
        optionGroups: [],
      });
      await request(app.getHttpServer())
        .get(`${STOREFRONT_ENDPOINT}/${created.id}`)
        .expect(404);
    });

    it('rejects external URLs and paths outside the product prefix', async () => {
      for (const objectKey of [
        'https://example.com/x.png',
        'products/../x.png',
        'products/%2e%2e/x.png',
        '/products/x.png',
        'private/x.png',
      ]) {
        const result = await post({
          ...payload(),
          images: [{ objectKey, sortOrder: 0 }],
        }).expect(400);
        expect(result.body).toMatchObject({
          message: [expect.stringContaining('images.0.objectKey')],
        });
      }
    });

    it('reports invalid field paths without saving the product', async () => {
      const input = payload();
      input.images[0].objectKey = 'https://example.com/invalid';
      input.variants[0].price = -1;
      input.optionGroups[0].minSelections = 2;
      input.optionGroups[1].values[0].extraPrice = 0.5;
      const response = await post(input).expect(400);
      expect(response.body).toMatchObject({
        message: expect.arrayContaining([
          expect.stringContaining('images.0.objectKey'),
          expect.stringContaining('variants.0.price'),
          expect.stringContaining('optionGroups.0.maxSelections'),
          expect.stringContaining('optionGroups.1.values.0.extraPrice'),
        ]),
      });
      expect(
        await database.db
          .select()
          .from(products)
          .where(eq(products.name, input.name)),
      ).toEqual([]);
    });

    it('rejects a missing category', async () => {
      const response = await post({
        ...payload(),
        categoryId: 2147483647,
      }).expect(404);
      expect(response.body).toMatchObject({ message: 'Category not found' });
    });

    // Bypass HTTP validation to trigger a real database constraint after earlier inserts.
    it('rolls back the transaction if the last option value fails', async () => {
      const input = payload();
      input.optionGroups[1].values[0].extraPrice = -1;
      await expect(
        app.get(ProductsService).create(input),
      ).rejects.toMatchObject({ cause: { code: '23514' } });
      expect(
        await database.db
          .select()
          .from(products)
          .where(eq(products.name, input.name)),
      ).toEqual([]);
    });
  });

  async function fixture(): Promise<AdminProductDetailResponse> {
    const response = await post(payload()).expect(201);
    const created: AdminProductDetailResponse = response.body;
    productIds.push(created.id);
    groupIds.push(...created.optionGroups.map((group) => group.id));
    return created;
  }

  describe('PATCH /api/admin/products/:id', () => {
    function patch(id: number, body: object) {
      return request(app.getHttpServer())
        .patch(`${ADMIN_ENDPOINT}/${id}`)
        .set('Cookie', cookie)
        .send(body);
    }

    it('requires authentication and rejects invalid IDs, missing products and categories', async () => {
      await request(app.getHttpServer())
        .patch(`${ADMIN_ENDPOINT}/${activeId}`)
        .send({ name: 'Denied' })
        .expect(401);
      await patch(0, { name: 'X' }).expect(400);
      await patch(2147483647, { name: 'X' }).expect(404);
      await patch(activeId, { categoryId: 2147483647 }).expect(404);
    });

    it('rejects empty, unknown, incomplete and malformed fields', async () => {
      for (const input of [
        {},
        { unknown: true },
        { name: ' ' },
        { images: [{ sortOrder: 0 }] },
        { variants: [{ name: 'A', price: -1 }] },
        { optionGroups: [{ ...payload().optionGroups[0], minSelections: 2 }] },
      ]) {
        await patch(activeId, input).expect(400);
      }
    });

    it('keeps omitted collections and hides unpublished products', async () => {
      const original = await fixture();
      await patch(original.id, { name: ' Updated ', isActive: false }).expect(
        200,
        { ...original, name: 'Updated', isActive: false },
      );
      await request(app.getHttpServer())
        .get(`${STOREFRONT_ENDPOINT}/${original.id}`)
        .expect(404);
    });

    it('reorders retained images and replaces supplied collections while preserving IDs', async () => {
      const item = await fixture();
      const group = item.optionGroups[0];
      const changes = {
        images: [
          { id: item.images[0].id, sortOrder: 2 },
          { objectKey: 'products/new.png', sortOrder: 0 },
        ],
        variants: [
          { ...item.variants[0], price: 8000 },
          { name: 'Medium', price: 9000 },
        ],
        optionGroups: [
          {
            ...group,
            values: [
              { ...group.values[0], extraPrice: 600 },
              { name: 'Card', extraPrice: 200 },
            ],
          },
          { name: 'New group', minSelections: 0, maxSelections: 1, values: [] },
        ],
      };
      const response = await patch(item.id, changes).expect(200);
      const updated: AdminProductDetailResponse = response.body;
      groupIds.push(...updated.optionGroups.map((g) => g.id));
      expect(updated.images).toEqual([
        {
          id: expect.any(Number),
          imageUrl: 'https://example.com/assets/products/new.png',
          sortOrder: 0,
        },
        { ...item.images[0], sortOrder: 2 },
      ]);
      expect(updated.variants).toEqual([
        changes.variants[0],
        { ...changes.variants[1], id: expect.any(Number) },
      ]);
      expect(updated.optionGroups).toMatchObject(changes.optionGroups);
      await request(app.getHttpServer())
        .get(`${ADMIN_ENDPOINT}/${item.id}`)
        .set('Cookie', cookie)
        .expect(200, updated);
      const empty = { images: [], variants: [], optionGroups: [] };
      await patch(item.id, empty).expect(200, { ...item, ...empty });
    });

    it('rejects duplicate and foreign IDs and rolls back earlier changes', async () => {
      const a = await fixture();
      const b = await fixture();
      for (const change of [
        { variants: [a.variants[0], a.variants[0]] },
        { variants: b.variants },
        { images: [{ id: b.images[0].id, sortOrder: 0 }] },
        { optionGroups: b.optionGroups },
        {
          images: [],
          variants: [],
          optionGroups: [
            { ...a.optionGroups[0], values: a.optionGroups[1].values },
          ],
        },
      ]) {
        await patch(a.id, { name: 'Must roll back', ...change }).expect(400);
      }
      for (const product of [a, b])
        await request(app.getHttpServer())
          .get(`${ADMIN_ENDPOINT}/${product.id}`)
          .set('Cookie', cookie)
          .expect(200, product);
    });
  });

  describe('DELETE /api/admin/products/:id', () => {
    function remove(id: number | string) {
      return request(app.getHttpServer())
        .delete(`${ADMIN_ENDPOINT}/${id}`)
        .set('Cookie', cookie);
    }

    it('requires an admin session and rejects invalid IDs', async () => {
      await request(app.getHttpServer())
        .delete(`${ADMIN_ENDPOINT}/${activeId}`)
        .expect(401);
      for (const id of ['invalid', 0, -1, 2147483648])
        await remove(id).expect(400);
    });

    it('deletes only the requested product and its related rows', async () => {
      const item = await fixture();
      const other = await fixture();
      const response = await remove(item.id).expect(204);
      expect(response.text).toBe('');
      const groups = item.optionGroups.map((group) => group.id);
      const db = database.db;
      expect(
        await db
          .select()
          .from(productOptionValues)
          .where(inArray(productOptionValues.groupId, groups)),
      ).toEqual([]);
      expect(
        await db
          .select()
          .from(productOptionGroups)
          .where(eq(productOptionGroups.productId, item.id)),
      ).toEqual([]);
      expect(
        await db
          .select()
          .from(productVariants)
          .where(eq(productVariants.productId, item.id)),
      ).toEqual([]);
      expect(
        await db
          .select()
          .from(productImages)
          .where(eq(productImages.productId, item.id)),
      ).toEqual([]);
      expect(
        await db.select().from(products).where(eq(products.id, item.id)),
      ).toEqual([]);
      await request(app.getHttpServer())
        .get(`${STOREFRONT_ENDPOINT}/${item.id}`)
        .expect(404);
      await request(app.getHttpServer())
        .get(`${ADMIN_ENDPOINT}/${item.id}`)
        .set('Cookie', cookie)
        .expect(404);
      await request(app.getHttpServer())
        .get(`${ADMIN_ENDPOINT}/${other.id}`)
        .set('Cookie', cookie)
        .expect(200, other);
      const missing = await remove(item.id).expect(404);
      expect(missing.body).toMatchObject({ message: 'Product not found' });
    });

    it('allows only one concurrent delete of an empty draft', async () => {
      const response = await post({
        ...payload(),
        isActive: false,
        images: [],
        variants: [],
        optionGroups: [],
      }).expect(201);
      const draft: AdminProductDetailResponse = response.body;
      productIds.push(draft.id);
      const results = await Promise.all([remove(draft.id), remove(draft.id)]);
      expect(
        results.map((result) => result.status).sort((a, b) => a - b),
      ).toEqual([204, 404]);
    });
  });
});
