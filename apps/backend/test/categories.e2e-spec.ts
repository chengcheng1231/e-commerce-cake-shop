import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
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
} from '../src/database/schema/index.js';

const ENDPOINT = '/api/admin/categories';

describe('Admin Categories (e2e)', () => {
  let app: INestApplication<App>;
  let database: DatabaseService;
  let adminId: number | undefined;
  let cookie: string;
  let slug: string;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    database = module.get(DatabaseService);
    const [admin] = await database.db
      .insert(adminUsers)
      .values({
        email: `test-${randomUUID()}@example.com`,
        name: 'Test Admin',
      })
      .returning({ id: adminUsers.id });
    adminId = admin.id;
    const { sessionToken } = await module
      .get(AuthService)
      .createSession(adminId);
    cookie = `admin_session=${sessionToken}`;
  });

  beforeEach(() => {
    slug = `test-category-${randomUUID()}`;
  });

  afterEach(async () => {
    // Remove only the category created for this test.
    await database.db
      .delete(categories)
      .where(inArray(categories.slug, [slug, `${slug}-updated`]));
  });

  afterAll(async () => {
    try {
      if (adminId !== undefined) {
        await database.db.delete(adminUsers).where(eq(adminUsers.id, adminId));
      }
    } finally {
      await app?.close();
    }
  });

  // Reject unauthenticated category creation with HTTP 401.
  it('requires an authenticated admin to create a category', async () => {
    await request(app.getHttpServer())
      .post(ENDPOINT)
      .send({ name: 'Test Category', slug })
      .expect(401);
  });

  // Reject missing, oversized, or malformed category fields with HTTP 400.
  it('validates the category name and slug', async () => {
    const invalidBodies = [
      {},
      { name: ' ', slug },
      { name: 'x'.repeat(101), slug },
      { name: 'Test Category', slug: 'Invalid Slug' },
      { name: 'Test Category', slug: 'x'.repeat(101) },
    ];
    for (const body of invalidBodies) {
      await request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Cookie', cookie)
        .send(body)
        .expect(400);
    }
  });

  // Persist a valid category and return its generated ID with HTTP 201.
  it('creates a category', async () => {
    const response = await request(app.getHttpServer())
      .post(ENDPOINT)
      .set('Cookie', cookie)
      .send({ name: ' Test Category ', slug })
      .expect(201);
    expect(response.body).toMatchObject({
      id: expect.any(Number),
      name: 'Test Category',
      slug,
    });
    const [category] = await database.db
      .select()
      .from(categories)
      .where(eq(categories.slug, slug));
    expect(category).toEqual(response.body);
  });

  // Return HTTP 409 for a duplicate slug, even when requests arrive concurrently.
  it('rejects duplicate category slugs', async () => {
    const responses = await Promise.all([
      request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Cookie', cookie)
        .send({ name: 'First Category', slug }),
      request(app.getHttpServer())
        .post(ENDPOINT)
        .set('Cookie', cookie)
        .send({ name: 'Second Category', slug }),
    ]);
    expect(
      responses.map((response) => response.status).sort((a, b) => a - b),
    ).toEqual([201, 409]);
    const conflict = responses.find((response) => response.status === 409);
    expect(conflict?.body).toMatchObject({
      statusCode: 409,
      message: 'Category slug already exists',
    });
  });

  async function createFixture(fixtureSlug = slug) {
    const [category] = await database.db
      .insert(categories)
      .values({ name: 'Test Category', slug: fixtureSlug })
      .returning();
    return category;
  }

  // Update only the fields sent by the client and return the updated category.
  it('updates a category name or slug independently', async () => {
    const category = await createFixture();
    const route = `${ENDPOINT}/${category.id}`;
    await request(app.getHttpServer())
      .patch(route)
      .set('Cookie', cookie)
      .send({ name: ' Updated Category ' })
      .expect(200)
      .expect({ ...category, name: 'Updated Category' });
    const updated = {
      ...category,
      name: 'Updated Category',
      slug: `${slug}-updated`,
    };
    await request(app.getHttpServer())
      .patch(route)
      .set('Cookie', cookie)
      .send({ slug: updated.slug })
      .expect(200)
      .expect(updated);
    const [stored] = await database.db
      .select()
      .from(categories)
      .where(eq(categories.id, category.id));
    expect(stored).toEqual(updated);
  });

  // Enforce authentication and reject invalid IDs, empty bodies, and invalid fields.
  it('validates category update requests', async () => {
    const category = await createFixture();
    const route = `${ENDPOINT}/${category.id}`;
    await request(app.getHttpServer())
      .patch(route)
      .send({ name: 'Updated Category' })
      .expect(401);
    for (const id of ['invalid', '01', '0', '-1', '2147483648']) {
      await request(app.getHttpServer())
        .patch(`${ENDPOINT}/${id}`)
        .set('Cookie', cookie)
        .send({ name: 'Updated Category' })
        .expect(400);
    }
    for (const body of [
      {},
      { name: null },
      { name: ' ' },
      { slug: 'INVALID' },
    ]) {
      await request(app.getHttpServer())
        .patch(route)
        .set('Cookie', cookie)
        .send(body)
        .expect(400);
    }
  });

  // Return HTTP 404 if the category no longer exists.
  it('rejects updates to a missing category', async () => {
    const category = await createFixture();
    await database.db.delete(categories).where(eq(categories.id, category.id));
    await request(app.getHttpServer())
      .patch(`${ENDPOINT}/${category.id}`)
      .set('Cookie', cookie)
      .send({ name: 'Updated Category' })
      .expect(404)
      .expect({
        statusCode: 404,
        message: 'Category not found',
        error: 'Not Found',
      });
  });

  // Reject duplicate slugs without modifying the existing category.
  it('rejects category updates that conflict with another slug', async () => {
    const category = await createFixture();
    const other = await createFixture(`${slug}-updated`);
    const response = await request(app.getHttpServer())
      .patch(`${ENDPOINT}/${category.id}`)
      .set('Cookie', cookie)
      .send({ slug: other.slug })
      .expect(409);
    expect(response.body).toMatchObject({
      statusCode: 409,
      message: 'Category slug already exists',
    });
    const [stored] = await database.db
      .select()
      .from(categories)
      .where(eq(categories.id, category.id));
    expect(stored).toEqual(category);
  });

  // Allow public category browsing while protecting the admin list.
  it('lists categories through the admin and storefront APIs', async () => {
    const category = await createFixture();
    await request(app.getHttpServer()).get(ENDPOINT).expect(401);
    const adminList = await request(app.getHttpServer())
      .get(ENDPOINT)
      .set('Cookie', cookie)
      .expect(200);
    const publicList = await request(app.getHttpServer())
      .get('/api/categories')
      .expect(200);
    expect(adminList.body).toContainEqual(category);
    expect(publicList.body).toContainEqual(category);
  });

  // Delete an unused category and return 404 if it is requested again.
  it('deletes an unused category', async () => {
    const category = await createFixture();
    const route = `${ENDPOINT}/${category.id}`;
    await request(app.getHttpServer())
      .delete(route)
      .set('Cookie', cookie)
      .expect(204);
    const [stored] = await database.db
      .select()
      .from(categories)
      .where(eq(categories.id, category.id));
    expect(stored).toBeUndefined();
    await request(app.getHttpServer())
      .delete(route)
      .set('Cookie', cookie)
      .expect(404);
  });

  // Reject unauthenticated deletions and invalid category IDs.
  it('validates category deletion requests', async () => {
    const category = await createFixture();
    await request(app.getHttpServer())
      .delete(`${ENDPOINT}/${category.id}`)
      .expect(401);
    for (const id of ['invalid', '01', '0', '-1', '2147483648']) {
      await request(app.getHttpServer())
        .delete(`${ENDPOINT}/${id}`)
        .set('Cookie', cookie)
        .expect(400);
    }
    const [stored] = await database.db
      .select()
      .from(categories)
      .where(eq(categories.id, category.id));
    expect(stored).toEqual(category);
  });

  // Preserve products and return HTTP 409 when a category is still in use.
  it('rejects deletion of a category assigned to products', async () => {
    const category = await createFixture();
    const [product] = await database.db
      .insert(products)
      .values({
        categoryId: category.id,
        name: 'Test Product',
        description: 'Temporary category deletion fixture',
      })
      .returning({ id: products.id });
    try {
      const response = await request(app.getHttpServer())
        .delete(`${ENDPOINT}/${category.id}`)
        .set('Cookie', cookie)
        .expect(409);
      expect(response.body).toMatchObject({
        statusCode: 409,
        message:
          'This category contains products. Please move them to another category or delete them before deleting this category.',
      });
      const [stored] = await database.db
        .select()
        .from(categories)
        .where(eq(categories.id, category.id));
      expect(stored).toEqual(category);
    } finally {
      await database.db.delete(products).where(eq(products.id, product.id));
    }
  });
});
