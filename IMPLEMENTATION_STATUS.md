# Implementation Status

### Phase 1: Development Environment

- [x] Verify `Git` installation (v2.45.2).
- [x] Initialize the `Git` repository.
- [x] Connect to the `GitHub` repository and push the initial commit.
- [x] Verify `Node.js` installation (v24.20.0).
- [x] Verify `pnpm` installation (v8.5.1).
- [x] Create a `pnpm` workspace (`apps/`, `packages/`, and root configuration).
- [x] Start `admin`, `storefront`, and `backend` together with `pnpm dev`.
- [x] Initialize `NestJS` project.
- [x] Install `@nestjs/config` for centralized configuration, validation, and easier testing through dependency injection.
- [x] Start `PostgreSQL` with Docker Compose and verify database connectivity.
- [x] Install and configure `pg` to connect NestJS to PostgreSQL.
- [x] Install and configure `Drizzle` as an ORM between `NestJS` and `pg` for type-safe SQL queries and data mapping.
- [x] Create an empty database `schema.ts`.
- [x] Configure `Drizzle Kit` and migration commands for database schema versioning (v1, v2, etc.).
- [x] Configure optional `NestJS Observe` for request tracing, application logs, performance metrics, and error monitoring.
- [x] Configure type-aware `Oxlint` to reject deprecated APIs across the workspace.
- [x] Centralize backend API errors in `common/messages/errors.ts` and storefront diagnostics in `messages/errors.ts`.
- [x] Share numeric and URL ID validation across product and category APIs and storefront product routes.

### Phase 2: Feature Development (Vertical Slices)

#### 2.1 Admin Authentication

- [x] Database Schema (`admin_users` and `admin_sessions`; migration applied).
- [x] Shared API Types (`Zod` validation for Google login).
- [x] Admin API & Testing (Google login, session lifecycle, `AuthGuard`, and account provisioning).
- [x] Admin Page (login and dashboard).
- [x] Admin API Integration & Testing (Google sign-in, session restoration, logout, and protected routes).

#### 2.2 Category Management

- [x] Database Schema (schema, initial migration, ERD, and seed data).
- [x] Shared API Types (`Zod` validation for category creation and updates, shared field limits, and error responses).
- [x] Admin API & Testing (CRUD, permissions, validation, and conflict handling).
- [x] Storefront API & Testing (public category list).
- [x] Admin Page (dashboard category management panel).
- [x] Admin API Integration & Testing.

#### 2.3 Product Catalog

- [x] Database Schema (migrations, ERD, and seed data; product images use `object_key`, and dependent records use `ON DELETE CASCADE`).
- [x] Shared API Types (`Product`, error responses, and `Zod` validation for `CreateProductRequest` and `UpdateProductRequest` with shared `Drizzle` length limits).
- [x] Admin API & Testing (product CRUD, authentication, and transactional updates and deletion).
- [x] Storefront API & Testing (published product list and detail with a shared development image placeholder).
- [x] Admin Page (dashboard product list, editor, and photo previews).
- [x] Admin API Integration & Testing (product CRUD, category selection, publishing, existing image ordering and removal, and session expiry).
- [x] Storefront Page (server-rendered product list and detail, route loading states, SEO metadata, category filter, variant and option pricing).
- [x] Storefront API Integration & Testing (public products and categories, publication status, price updates, initial HTML and missing product handling).

#### 2.4 Shopping Cart

- [ ] Database Schema.
- [ ] Shared API Types.
- [ ] Admin API & Testing (if applicable).
- [ ] Storefront API & Testing (if applicable).
- [ ] Admin Page (if applicable).
- [ ] Admin API Integration & Testing (if applicable).
- [ ] Storefront Page (if applicable).
- [ ] Storefront API Integration & Testing (if applicable).

#### 2.5 Delivery Fee Calculation

- [ ] Database Schema.
- [ ] Shared API Types.
- [ ] Admin API & Testing (if applicable).
- [ ] Storefront API & Testing (if applicable).
- [ ] Admin Page (if applicable).
- [ ] Admin API Integration & Testing (if applicable).
- [ ] Storefront Page (if applicable).
- [ ] Storefront API Integration & Testing (if applicable).

#### 2.6 Order Creation

- [ ] Database Schema.
- [ ] Shared API Types.
- [ ] Admin API & Testing (if applicable).
- [ ] Storefront API & Testing (if applicable).
- [ ] Admin Page (if applicable).
- [ ] Admin API Integration & Testing (if applicable).
- [ ] Storefront Page (if applicable).
- [ ] Storefront API Integration & Testing (if applicable).

#### 2.7 Payment Integration

- [ ] Database Schema.
- [ ] Shared API Types.
- [ ] Admin API & Testing (if applicable).
- [ ] Storefront API & Testing (if applicable).
- [ ] Admin Page (if applicable).
- [ ] Admin API Integration & Testing (if applicable).
- [ ] Storefront Page (if applicable).
- [ ] Storefront API Integration & Testing (if applicable).

#### 2.8 Custom Cake Inquiry (later priority)

- [ ] Database Schema.
- [ ] Shared API Types.
- [ ] Admin API & Testing (if applicable).
- [ ] Storefront API & Testing (if applicable).
- [ ] Admin Page (if applicable).
- [ ] Admin API Integration & Testing (if applicable).
- [ ] Storefront Page (if applicable).
- [ ] Storefront API Integration & Testing (if applicable).

#### 2.9 Order Management

- [ ] Database Schema.
- [ ] Shared API Types.
- [ ] Admin API & Testing (if applicable).
- [ ] Storefront API & Testing (if applicable).
- [ ] Admin Page (if applicable).
- [ ] Admin API Integration & Testing (if applicable).
- [ ] Storefront Page (if applicable).
- [ ] Storefront API Integration & Testing (if applicable).

### Phase 3: Deployment & Operations

- [ ] Provision a VPS (Ubuntu 24.04 LTS); provider selection pending.
- [ ] Containerize the application (Dockerfile + Docker Compose).
- [ ] Configure `Nginx` for the `Next.js` server, static admin files, and `NestJS` API.
- [ ] Set up automated deployment (GitHub Actions).
- [ ] Configure the domain and DNS (Cloudflare).
- [ ] Configure HTTPS certificates (Let's Encrypt + Certbot).
- [ ] Set up image storage (Cloudflare R2).
- [ ] Automate database backups (pg_dump + cron + R2).
- [ ] Test database restoration (pg_restore).
- [ ] Set up system monitoring (Prometheus + Grafana).
- [ ] Set up website availability monitoring (UptimeRobot).
- [ ] Run load tests (k6).
- [ ] Launch production (requires the project owner's separate authorization).

### Planned Resource Optimizations — Later

- [ ] Run production builds in CI/CD.
- [ ] Limit PostgreSQL memory usage and database connections.
- [ ] Limit concurrent image compression tasks.

### Other Pending Items

- [ ] Gallery categories.
- [ ] Traffic analytics (later priority).
