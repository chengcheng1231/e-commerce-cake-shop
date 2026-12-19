# Backend

NestJS + TypeScript API.

Run the following commands from the repository root.

## Development

```bash
pnpm install
pnpm --filter backend start:dev
```

Default API address: `http://localhost:3000`.

## Build and Quality Checks

```bash
pnpm --filter backend build
pnpm --filter backend lint
pnpm --filter backend test
pnpm --filter backend test:e2e
```

The backend uses Oxlint, Prettier, Vitest, and Supertest.
