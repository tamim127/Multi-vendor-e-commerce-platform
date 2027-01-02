# Aureon Marketplace

Multi-vendor marketplace: Next.js 16 (App Router), React 19, PostgreSQL (raw SQL), Argon2id sessions. Storefront, customer account, seller console and admin console.

There is no real payment provider, and AI features use a mock unless you configure one.

## Requirements

Node 22+, pnpm 10 (`corepack enable`), PostgreSQL 16+ (developed on 18).

## Run locally

```bash
pnpm install
cp .env.example .env.local        # set DATABASE_URL and NEXT_PUBLIC_APP_URL
pnpm db:migrate up
pnpm catalog:import               # sample catalog
pnpm admin:create --email you@example.com
pnpm dev
```

Set `PAYMENT_PROVIDER=test` to try checkout with the fake payment provider (development only).

## Checks

| Command | What it does |
|---|---|
| `pnpm lint`, `pnpm typecheck` | ESLint, TypeScript |
| `pnpm test` | Vitest. Integration tests need a database: `TEST_DATABASE_URL` (default `postgresql://postgres@localhost:5433/aureon_marketplace_test`), migrated |
| `pnpm build` | Production build |
| `pnpm test:e2e` | Playwright. Starts `next dev` on `E2E_PORT` (default 3200) against `DATABASE_URL`, which must be migrated, imported and disposable: the tests write to it and create an admin. A server already on that port is reused |

CI (`.github/workflows/ci.yml`) runs all of these, plus a container smoke test.

## Deploy

```bash
POSTGRES_PASSWORD=... NEXT_PUBLIC_APP_URL=https://shop.example.com docker compose up -d --build
```

See `docs/DEPLOYMENT-GUIDE.md` before putting real users on it, and `docs/api/` for the API.
