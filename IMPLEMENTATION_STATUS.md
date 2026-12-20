# Implementation Status

### Phase 1: Development Environment

- [x] Verify `Git` installation (v2.45.2).
- [x] Initialize the `Git` repository.
- [x] Connect to the `GitHub` repository and push the initial commit.
- [x] Verify `Node.js` installation (v24.20.0).
- [x] Verify `pnpm` installation (v8.5.1).
- [x] Create a `pnpm` workspace (`apps/`, `packages/`, and root configuration).
- [x] Initialize `NestJS` project.
- [x] Install `@nestjs/config` for centralized configuration, validation, and easier testing through dependency injection.
- [x] Start `PostgreSQL` with Docker Compose and verify database connectivity.
- [x] Install and configure `pg` to connect NestJS to PostgreSQL.
- [x] Install and configure `Drizzle` as an ORM between `NestJS` and `pg` for type-safe SQL queries and data mapping.
- [x] Create an empty database `schema.ts`.
- [x] Configure `Drizzle Kit` and migration commands for database schema versioning (v1, v2, etc.).
- [x] Configure optional `NestJS Observe` for request tracing, application logs, performance metrics, and error monitoring.

### Phase 2: Feature Development (Vertical Slices)

#### 2.1 Product Catalog

- [ ] Design the `products` table (Drizzle).
- [ ] Design the `product_images` table (Drizzle).
- [ ] Design the `product_variants` table (Drizzle).
- [ ] Generate an entity relationship diagram (KES Schema Visualizer).
- [ ] Run database migrations (Drizzle Kit).
- [ ] Populate test data (Drizzle Seed).
- [ ] Build product list and detail APIs (NestJS).
- [ ] Initialize the frontend (Next.js + TypeScript).
- [ ] Build product list and detail pages (Next.js).
- [ ] Connect product query APIs (Fetch API).
- [ ] Backend tests (`Vitest` + `Supertest`).
- [ ] Frontend tests (Vitest + React Testing Library).
- [ ] End-to-end tests (Playwright).

#### 2.2 Shopping Cart

- [ ] Implement shopping cart functionality; details pending.

#### 2.3 Delivery Fee Calculation

- [ ] Implement delivery fee calculation; details pending.

#### 2.4 Order Creation

- [ ] Implement order creation; details pending.

#### 2.5 Payment Integration

- [ ] Implement payment integration; details pending.

#### 2.6 Custom Cake Inquiry

- [ ] Implement custom inquiries, including multiple reference images and the quote/payment-link flow (later priority).

#### 2.7 Product Management

- [ ] Implement admin product management; details pending.

#### 2.8 Order Management

- [ ] Implement admin order management; details pending.

### Phase 3: Deployment & Operations

- [ ] Provision a VPS (Ubuntu 24.04 LTS); provider selection pending.
- [ ] Containerize the application (Dockerfile + Docker Compose).
- [ ] Configure the reverse proxy (Nginx).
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

- [ ] Serve Next.js static exports through Nginx.
- [ ] Run production builds in CI/CD.
- [ ] Limit PostgreSQL memory usage and database connections.
- [ ] Limit concurrent image compression tasks.

### Other Pending Items

- [ ] Gallery categories.
- [ ] Traffic analytics (later priority).
