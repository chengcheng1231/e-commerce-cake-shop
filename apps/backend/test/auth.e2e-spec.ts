import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import type { AdminUser } from '@cake-shop/shared';
import { createHash, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { LoginTicket, OAuth2Client } from 'google-auth-library';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { DatabaseService } from '../src/database/database.service.js';
import {
  adminSessions,
  adminUsers,
} from '../src/database/schema/auth.schema.js';

const CLIENT_ID = 'test-client-id';
const LOGIN = '/api/admin/auth/google';
const ME = '/api/admin/auth/me';
const LOGOUT = '/api/admin/auth/logout';
const CATEGORIES = '/api/admin/categories';

describe('Admin Authentication (e2e)', () => {
  // Requires a migrated local PostgreSQL database. Google verification is mocked.
  let app: INestApplication<App>;
  let database: DatabaseService;
  let admin: AdminUser;
  let googleSub: string;

  beforeAll(async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', CLIENT_ID);
    vi.stubEnv('COOKIE_SECURE', 'false');
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    database = module.get(DatabaseService);
  });

  beforeEach(async () => {
    const fixtureId = randomUUID();
    googleSub = `test-google-${fixtureId}`;
    const [user] = await database.db
      .insert(adminUsers)
      .values({
        email: `test-${fixtureId}@gmail.com`,
        name: 'Test Admin',
      })
      .returning({
        id: adminUsers.id,
        email: adminUsers.email,
        name: adminUsers.name,
      });
    admin = user;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    // Remove only the test account and its sessions through the foreign key.
    if (admin)
      await database.db.delete(adminUsers).where(eq(adminUsers.id, admin.id));
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  function mockGoogleIdentity(email = admin.email, verified = true) {
    const now = Math.floor(Date.now() / 1000);
    return vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(
      async () =>
        new LoginTicket(undefined, {
          iss: 'https://accounts.google.com',
          aud: CLIENT_ID,
          sub: googleSub,
          email,
          email_verified: verified,
          iat: now,
          exp: now + 3600,
        }),
    );
  }

  async function login(): Promise<string> {
    const response = await request(app.getHttpServer())
      .post(LOGIN)
      .send({ credential: 'test-google-credential' })
      .expect(200)
      .expect(admin);
    const header: unknown = response.headers['set-cookie'];
    const cookie = Array.isArray(header) ? header[0] : header;
    if (typeof cookie !== 'string') {
      throw new Error('Expected a session cookie');
    }
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/api\/admin/);
    expect(cookie).not.toMatch(/; Secure/);
    return cookie.split(';')[0];
  }

  // Reject missing credentials (400) and non-JSON requests (415).
  it('rejects missing credentials and unsupported content types', async () => {
    const missing = await request(app.getHttpServer())
      .post(LOGIN)
      .send({})
      .expect(400);
    expect(missing.body).toMatchObject({
      statusCode: 400,
      message: 'Google credential is required',
    });
    const unsupported = await request(app.getHttpServer())
      .post(LOGIN)
      .type('form')
      .send({ credential: 'test' })
      .expect(415);
    expect(unsupported.body).toMatchObject({
      statusCode: 415,
      message: 'Expected application/json',
    });
  });

  // Return 401 when Google cannot verify the ID token.
  it('rejects invalid Google credentials', async () => {
    vi.spyOn(OAuth2Client.prototype, 'verifyIdToken').mockImplementation(
      async () => {
        throw new Error('Invalid ID token');
      },
    );
    const response = await request(app.getHttpServer())
      .post(LOGIN)
      .send({ credential: 'invalid' })
      .expect(401);
    expect(response.body).toMatchObject({
      statusCode: 401,
      message: 'Invalid Google credential',
    });
  });

  // Return 401 when the Google account's email is unverified.
  it('rejects unverified Google email addresses', async () => {
    mockGoogleIdentity(admin.email, false);
    await request(app.getHttpServer())
      .post(LOGIN)
      .send({ credential: 'test' })
      .expect(401);
  });

  // Return 403 when the verified Google account is not an authorized admin.
  it('rejects Google accounts without admin access', async () => {
    mockGoogleIdentity(`unknown-${randomUUID()}@gmail.com`);
    const response = await request(app.getHttpServer())
      .post(LOGIN)
      .send({ credential: 'test' })
      .expect(403);
    expect(response.body).toMatchObject({
      statusCode: 403,
      message: 'Admin access denied',
    });
  });

  // Verify first sign-in, hashed session storage, protected API access, and repeat sign-in.
  it('binds the Google identity, hashes the session token, and allows repeat sign-in', async () => {
    const verify = mockGoogleIdentity();
    const cookie = await login();
    expect(verify).toHaveBeenCalledWith({
      idToken: 'test-google-credential',
      audience: CLIENT_ID,
    });
    const [user] = await database.db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, admin.id));
    expect(user.googleSub).toBe(googleSub);
    const [session] = await database.db
      .select()
      .from(adminSessions)
      .where(eq(adminSessions.adminUserId, admin.id));
    expect(session.tokenHash).toBe(
      createHash('sha256')
        .update(cookie.slice('admin_session='.length))
        .digest('hex'),
    );
    expect(session.expiresAt.getTime()).toBeGreaterThan(Date.now());
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', cookie)
      .expect(200)
      .expect(admin);
    await request(app.getHttpServer())
      .get(CATEGORIES)
      .set('Cookie', cookie)
      .expect(200);
    expect(await login()).not.toBe(cookie);
  });

  // Return 401 when the session cookie is missing, invalid, unknown, or duplicated.
  it('protects admin routes from missing, invalid, and ambiguous cookies', async () => {
    await request(app.getHttpServer()).get(CATEGORIES).expect(401);
    await request(app.getHttpServer()).get(ME).expect(401);
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', 'admin_session=invalid')
      .expect(401);
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', `admin_session=${'a'.repeat(64)}`)
      .expect(401);
    mockGoogleIdentity();
    const cookie = await login();
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', `${cookie}; ${cookie}`)
      .expect(401);
  });

  // Return 401 after the session has expired.
  it('rejects expired sessions', async () => {
    mockGoogleIdentity();
    const cookie = await login();
    await database.db
      .update(adminSessions)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(adminSessions.adminUserId, admin.id));
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', cookie)
      .expect(401);
  });

  // Reject existing sessions (401) and new sign-ins (403) for disabled admins.
  it('rejects sign-in and sessions for disabled admin accounts', async () => {
    mockGoogleIdentity();
    const cookie = await login();
    await database.db
      .update(adminUsers)
      .set({ isActive: false })
      .where(eq(adminUsers.id, admin.id));
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', cookie)
      .expect(401);
    await request(app.getHttpServer())
      .post(LOGIN)
      .send({ credential: 'test' })
      .expect(403);
  });

  // Return 204, revoke only the current session, clear its cookie, and allow repeat logout.
  it('revokes a session and clears its cookie while preserving other sessions', async () => {
    mockGoogleIdentity();
    const cookie = await login();
    const otherCookie = await login();
    const response = await request(app.getHttpServer())
      .post(LOGOUT)
      .set('Cookie', cookie)
      .expect(204);
    expect(response.headers['set-cookie']).toEqual([
      expect.stringMatching(
        /admin_session=;.*Path=\/api\/admin.*Expires=Thu, 01 Jan 1970/,
      ),
    ]);
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', cookie)
      .expect(401);
    await request(app.getHttpServer())
      .get(ME)
      .set('Cookie', otherCookie)
      .expect(200)
      .expect(admin);
    await request(app.getHttpServer())
      .post(LOGOUT)
      .set('Cookie', cookie)
      .expect(204);
    await request(app.getHttpServer()).post(LOGOUT).expect(204);
  });
});
