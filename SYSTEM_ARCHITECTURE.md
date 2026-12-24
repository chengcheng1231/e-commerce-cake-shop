# System Architecture

## Planned Technology Stack

| Item | Technology |
| --- | --- |
| Storefront | `Next.js` + `TypeScript` |
| Admin | `React` + `Vite` + `TypeScript` |
| Backend | NestJS + TypeScript |
| Database | PostgreSQL |
| ORM | Drizzle |
| Database Visualization | KES Schema Visualizer |
| Package Manager | pnpm |
| Local Environment | Docker Compose |
| Image Storage | Cloudflare R2 |
| Migrations / Seed Data | Drizzle Kit / Drizzle Seed |
| Backend Tests | `Vitest` + `Supertest` |
| Frontend Tests | Vitest + React Testing Library |
| End-to-End / Load Tests | Playwright / k6 |
| Deployment | Ubuntu 24.04 LTS, Docker Compose, Nginx, GitHub Actions |
| DNS / HTTPS | Cloudflare / Let's Encrypt + Certbot |
| Database Backups / Restore | pg_dump + cron + R2 / pg_restore |
| Monitoring | Prometheus + Grafana, UptimeRobot |

- Backend: NestJS + TypeScript. Chosen for its clear module and layering conventions (Modules, Controllers, and Services)
- Hosting provider: Oracle Cloud, DigitalOcean, or LiftUpHosting; final selection pending.

## Workspace Structure

```text
apps/
├── storefront/   # Customer storefront
├── admin/        # Store management dashboard
└── backend/      # Shared NestJS API
packages/
└── shared/       # Shared API request and response types
```

## Storefront Rendering and Hosting

Run the storefront as a `Next.js` server alongside `NestJS` and `PostgreSQL` on the VPS. In production, `Nginx` will proxy storefront requests to `Next.js`, serve the static `Vite` admin build, and forward `/api` requests to `NestJS`.

The product list and detail pages use `Server Components` to fetch public data directly from `NestJS` via the server-side `API_PROXY_TARGET`. Each request uses `cache: 'no-store'` so newly rendered pages reflect product changes without a rebuild. Initial HTML includes product content and metadata for search engines. `Client Components` handle filtering, image selection, options, and price calculations.

Public endpoints use the `/api` prefix. Admin endpoints use `/api/admin` and require admin authentication and authorization.

Admin authentication uses Google sign-in with pre-authorized accounts, server-side sessions, and HTTP-only cookies. The first verified sign-in binds the Google subject identifier to the authorized account.

## Planned Optimizations — Implement Later

- Run production builds in CI/CD.
- Limit PostgreSQL memory usage and database connections.
- Store and serve images through Cloudflare R2.
- Limit concurrent image compression tasks.
