# Multi-Vendor Marketplace

A multi-vendor e-commerce platform with a customer storefront, a seller area and an admin panel, built with Next.js 16, React 19, TypeScript and PostgreSQL.

> **Status: in development.** There is no real payment provider yet, so this is not ready for public commercial use. AI features return sample answers unless you configure a provider.

## Features

- **Storefront:** product catalog with search, filters, categories, brands and seller stores
- **Shopping:** guest and signed-in carts, wishlist, checkout and order pages
- **Seller area:** application, products, inventory, orders and analytics
- **Admin panel:** sellers, products, orders, customers, coupons, promotions, returns, refunds, reviews, inbox and audit logs
- **Security:** Argon2id password hashing, database-backed sessions, CSRF checks, server-side role-based access control, security headers and PostgreSQL-backed rate limiting
- **Database:** versioned SQL migrations, inventory reservations and idempotent order handling

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI, TanStack Query |
| Backend | Next.js API routes, PostgreSQL (`pg`), Zod, Argon2 |
| Testing | Vitest, Testing Library, Playwright |

## Getting started

You need Node.js 22 or newer, pnpm 10 (`corepack enable`) and PostgreSQL 16 or newer.

```bash
git clone https://github.com/tamim127/Multi-vendor-e-commerce-platform.git
cd Multi-vendor-e-commerce-platform
pnpm install
cp .env.example .env.local   # then set DATABASE_URL and NEXT_PUBLIC_APP_URL
pnpm db:migrate
pnpm db:seed                  # sample catalog
pnpm admin:create --email you@example.com
pnpm dev
```

Set `PAYMENT_PROVIDER=test` to try checkout with the test payment provider (development only).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` / `pnpm start` | Build and run for production |
| `pnpm test` | Run the Vitest tests. Integration tests need a migrated database in `TEST_DATABASE_URL` (default `postgresql://postgres@localhost:5433/aureon_marketplace_test`) |
| `pnpm test:e2e` | Run the Playwright tests. Starts `next dev` on `E2E_PORT` (default 3200), or reuses a server there. Use a disposable, migrated and seeded database: the tests write to it and create an admin |
| `pnpm typecheck` | Check TypeScript types |
| `pnpm lint` | Run ESLint |

CI (`.github/workflows/ci.yml`) runs on pull requests and pushes to `main`, and includes a container smoke test.

## Deploy

```bash
POSTGRES_PASSWORD=... NEXT_PUBLIC_APP_URL=https://shop.example.com docker compose up -d --build
```

See [the deployment guide](docs/DEPLOYMENT-GUIDE.md) before putting real users on it, and `docs/api/` for the API.

## Project layout

```
src/app/        pages and API routes
src/features/   storefront, seller, admin and AI features
src/server/     services, authentication, database and migrations
docs/           architecture, security and deployment notes
```

## Not finished yet

- Payment processing and seller payouts
- Live email delivery (needs provider credentials)
- Direct file uploads to object storage

See [Production readiness](docs/PRODUCTION-READINESS.md) for details.

## Author

[MD Tamiul Alam](https://github.com/tamim127)
