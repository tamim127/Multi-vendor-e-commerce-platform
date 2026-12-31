# Multi-Vendor Marketplace

A multi-vendor e-commerce platform with a customer storefront, a seller area and an admin panel, built with Next.js, TypeScript and PostgreSQL.

> **Status: in development.** Online payments are not connected yet, so this is not ready for public commercial use.

## Features

- **Storefront:** product catalog with search, filters, categories, brands and seller stores
- **Shopping:** guest and signed-in carts, wishlist, checkout and order pages
- **Seller area:** application, products, inventory, orders and analytics
- **Admin panel:** sellers, products, orders, customers, coupons, promotions, returns, refunds, reviews and audit logs
- **Security:** Argon2id password hashing, database-backed sessions, CSRF checks and server-side role-based access control
- **Database:** versioned SQL migrations, inventory reservations and idempotent order handling

## Tech stack

| Area | Tools |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, Radix UI, TanStack Query |
| Backend | Next.js API routes, PostgreSQL (`pg`), Zod, Argon2 |
| Testing | Vitest, Testing Library, Playwright |

## Getting started

You need Node.js 22, pnpm and a running PostgreSQL server.

```bash
git clone https://github.com/tamim127/Multi-vendor-e-commerce-platform.git
cd Multi-vendor-e-commerce-platform
pnpm install
cp .env.example .env.local   # then set DATABASE_URL and SESSION_SECRET
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open http://localhost:3000.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` / `pnpm start` | Build and run for production |
| `pnpm test` | Run the Vitest tests |
| `pnpm test:e2e` | Run the Playwright tests |
| `pnpm typecheck` | Check TypeScript types |
| `pnpm lint` | Run ESLint |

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
- Shared rate limiting for multiple servers
- Direct file uploads to object storage

See [Production readiness](docs/PRODUCTION-READINESS.md) for details.

## Author

[MD Tamiul Alam](https://github.com/tamim127)
