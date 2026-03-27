# App Vendas (POC)

Proof-of-concept platform for clothing resale operations:

- **Admin:** product/variant inventory, stock adjustments, orders, status updates, payments, reseller balances, dashboard overview
- **Reseller:** catalog, cart/checkout, order history, balance and payment history, dashboard-style panel
- **Public catalog:** shareable store/product pages with slug routes, WhatsApp CTA, share button, and Open Graph metadata
- **Variant-level stock:** `Product → Size → Color → Quantity`

All **user-facing UI copy** is in **Brazilian Portuguese (pt-BR)**. Application code and this README are in **English**.

## Stack

- Next.js (App Router)
- Prisma + PostgreSQL
- JWT cookie authentication (`httpOnly`)
- Tailwind CSS
- Zod for request validation
- Vitest for automated tests
- Capacitor (Android shell using remote URL)

## Project structure

| Path | Purpose |
|------|---------|
| `src/app` | Pages (App Router) and API route handlers (thin controllers) |
| `src/components` | Reusable UI (catalog cards, cart, balance, order status badges) |
| `src/server/db` | Prisma client singleton |
| `src/server/services` | Business logic: orders, stock, balances, payments, admin dashboard aggregates |
| `src/server/validation` | Zod schemas (pt-BR error messages) + Zod error helpers |
| `src/lib` | API helpers, structured `logEvent` |
| `src/lib/auth` | Session JWT/cookies, password helpers, [`requireRole.ts`](src/lib/auth/requireRole.ts) (`requireAdmin` / `requireReseller`) |
| `prisma` | Schema, migrations, seed |

## Reliability & architecture (POC improvements)

### Stock and concurrency

- Order creation runs in `prisma.$transaction()` with **`SERIALIZABLE`** isolation.
- Cart lines with the same `variantId` are merged before processing.
- Stock is checked before decrement; decrement uses conditional `updateMany` (`stockQuantity >= quantity`) so stock cannot go negative.
- Insufficient stock returns a clear **pt-BR** error, e.g. `Estoque insuficiente para este produto.`

### Business logic in services

API routes validate input (Zod), call services, and return JSON. Heavy logic lives under `src/server/services`, including:

- `order.service` — create order, change order status (including restock on cancel)
- `variant.service` — stock increase/decrease
- `balance.service` — reseller balance aggregates
- `payment.service` — register payment
- `product.service` — create product with variants
- `adminDashboard.service` — admin dashboard snapshot (recent orders, debtors, top products)

### Validation

- Central schemas in `src/server/validation/schemas.ts` (login, products/variants, checkout, payments, order status, stock patch, catalog query).
- First Zod issue message is returned via `zodFirstErrorMessage` so clients get specific **pt-BR** messages instead of a generic “invalid payload”.

### Authorization

- `requireAdmin()` — `/api/admin/*`
- `requireReseller()` — `/api/reseller/*`
- Implemented via `requireAdmin` / `requireReseller` in [`src/lib/auth/requireRole.ts`](src/lib/auth/requireRole.ts) (barrel re-export from [`src/lib/auth/index.ts`](src/lib/auth/index.ts)).

### Public catalog and slugs

- `Store` uses stable `slug` for public URLs (`/catalog/[storeSlug]`).
- `Product` uses tenant-scoped slug (`@@unique([storeId, slug])`) for public product URLs (`/p/[storeSlug]/[productSlug]`).
- Public pages show only active products (`isActive = true`).
- Product creation auto-generates unique slugs inside each store (`dress-floral`, `dress-floral-2`, ...).

### Balance

- `getResellerBalance` returns:

  ```ts
  { totalOrders, totalPayments, currentBalance }
  ```

- Formula: **`currentBalance = totalOrders - totalPayments`** (non-cancelled orders only for `totalOrders`).

### Logging

- `src/lib/logger.ts` exposes `logEvent(event, payload)` — one JSON line per event on stdout (order created, status changed, stock updated, payment registered).

### Security hardening

- Middleware applies defensive headers globally (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`).
- Middleware also applies CSP and HSTS (in production).
- Public dynamic routes validate slug format early and return `notFound()` for invalid inputs.
- Public catalog queries use minimal field selection to reduce accidental data exposure.
- API mutation routes now enforce same-origin checks and in-memory rate limiting.

## UI (POC)

- **Sidebar navigation** for admin (`src/app/admin/layout.tsx`) and reseller (`src/app/reseller/layout.tsx`) areas.
- **Catalog:** product image, name, variant count, total stock, reseller price range, **Adicionar ao Carrinho**, quantity capped by available stock.
- **Order status:** colored badges (yellow / blue / green / red) with labels: Pendente, Preparando, Enviado, Cancelado.
- **Reseller panel** (`/reseller/balance`): Saldo Atual, Pedidos recentes, Histórico de pagamentos.
- **Admin dashboard** (`/admin/dashboard`): recent orders, revendedoras com saldo devedor, produtos mais vendidos.

## Database models

- `Store` (tenant)
- `User` (`ADMIN`, `RESELLER`)
- `Product`
- `ProductVariant` (size, color, stock, resellerPrice)
- `Order` + `OrderItem` (variant reference + price snapshot)
- `Payment`

## API routes

### Auth

- `POST /api/auth/login` — body: `{ email, password }`
- `POST /api/auth/logout`
- `GET /api/auth/me`

### Catalog (authenticated)

- `GET /api/products` — query: `name`, `size`, `color` (optional filters)
- List endpoints support pagination query params: `page` and `limit`.

### Public catalog (no auth)

- `GET /catalog/:storeSlug` — public store catalog page
- `GET /p/:storeSlug/:productSlug` — public product page with WhatsApp CTA + share button + Open Graph metadata

### Admin (`ADMIN` only)

- `GET /api/admin/dashboard` — recent orders, resellers with positive balance (debt), top products by sold quantity
- `POST /api/admin/products` — create product + variants
- `PATCH /api/admin/products/:id`
- `POST /api/admin/products/:id/image` — set `imageUrl` JSON body after upload
- `POST /api/admin/products/:id/variants` — upsert variants
- `PATCH /api/admin/variants/:id/stock` — `{ action: "increase" | "decrease", quantity }`
- `POST /api/admin/upload` — multipart `file` → `{ imageUrl }`
- `GET /api/admin/orders`
- `PATCH /api/admin/orders/:id/status` — `{ status }`
- `GET /api/admin/resellers`
- `GET /api/admin/resellers/:id/balance`
- `POST /api/admin/payments` — `{ resellerId, amount, note? }`

### Reseller (`RESELLER` only)

- `POST /api/reseller/orders` — `{ items: [{ variantId, quantity }] }`
- `GET /api/reseller/orders`
- `GET /api/reseller/balance`
- `GET /api/reseller/payments`

## Multi-tenant architecture

- Tenant boundary is defined by `Store` + `storeId` in `User`, `Product`, `ProductVariant`, `Order`, and `Payment`.
- Session/JWT now carries `storeId` together with `userId` and `role`.
- API routes resolve `storeId` from the authenticated user and pass it to services.
- Services scope database reads/writes with `where: { storeId }` (and composite filters when needed).
- Existing single-tenant data is migrated to one default store (`Loja padrão`) via backfill.

### Key pages

| Route | Description |
|-------|-------------|
| `/` | Landing with links to login, reseller catalog, admin dashboard |
| `/login` | Login |
| `/admin/dashboard` | Admin overview |
| `/admin/products`, `/admin/orders`, `/admin/balances` | Admin CRUD / ops |
| `/reseller/catalog` | Catalog + cart |
| `/reseller/orders` | Order list |
| `/reseller/balance` | Reseller dashboard (balance + recent orders + payments) |
| `/catalog/[storeSlug]` | Public store catalog (no login) |
| `/p/[storeSlug]/[productSlug]` | Public product page (no login) |

## Local setup

1. Install dependencies: `npm install`
2. Configure environment: copy `.env.example` to `.env`
   - Set `DATABASE_URL` and `JWT_SECRET`
   - Optional JWT hardening overrides: `JWT_ISSUER`, `JWT_AUDIENCE`
   - Optional for public product CTA: `NEXT_PUBLIC_WHATSAPP_NUMBER` (or server-only `WHATSAPP_NUMBER`)
3. Generate Prisma client: `npm run prisma:generate`
4. Run Prisma migrations:
   - Fresh DB: `npm run prisma:migrate -- --name init`
   - Existing DB with old schema: apply multi-tenant migration and backfill:
     - `npm run prisma:migrate -- --name store_phase_a`
     - `npm run prisma:backfill-default-store`
   - Slug/public-catalog migration:
      - `npm run prisma:migrate -- --name add_store_product_slugs`
5. Seed demo data: `npm run prisma:seed`
6. Start app: `npm run dev`
7. Run full checks before merge: `npm run check`

## Mobile app (Capacitor, Android first)

This repository now uses Capacitor instead of PWA service workers.

1. Set mobile server URL for build/sync commands:
   - PowerShell: `$env:CAPACITOR_SERVER_URL="https://your-production-domain.com"`
2. Sync Android project:
   - `npm run cap:sync:android`
3. Open Android Studio:
   - `npm run cap:open:android`
4. Build and run debug app from Android Studio.

Capacitor configuration:
- `appId`: `com.appvendas.mobile`
- `appName`: `App Vendas`
- remote URL strategy (`server.url`) with HTTPS-only policy.
- fallback page for connectivity errors: `public/mobile-connection-error.html`

Mobile runtime additions:
- Capacitor detection (`window.Capacitor` / native platform) in `src/lib/mobile/client.ts`.
- External links (e.g. WhatsApp) are opened via system browser on mobile app.
- Mobile WebView diagnostics bootstrap posts client-side errors to `POST /api/client-logs`.

Demo users (from seed):

- Admin: `admin@appvendas.com` / `admin123`
- Reseller: `reseller@appvendas.com` / `reseller123`

## Multi-tenant test guide

1. Ensure PostgreSQL is running (Docker/local) and migrations are applied.
2. Run `npm run prisma:backfill-default-store` at least once on existing databases.
3. Start app with `npm run dev`.
4. Login with seeded admin, create at least one product and variant.
5. Login with seeded reseller, place an order, then check:
   - `/reseller/orders`
   - `/reseller/balance`
   - `/reseller/payments`
6. Return to admin and verify:
   - `/admin/orders`
   - `/admin/dashboard`
   - `/admin/balances`
7. API smoke checks (authenticated cookie required):
   - `GET /api/products`
   - `GET /api/admin/orders`
   - `GET /api/reseller/orders`
8. Data isolation validation in DB:
   - Confirm tenantized tables have `storeId` populated.
   - Confirm service queries include `storeId` filters.
   - Confirm users only see data from their own store.
9. Regression checks:
   - `npm run lint`
   - `npm run build`
10. Optional safety test:
   - Create a second store/user manually in DB.
   - Confirm cross-store visibility does not occur in product, order, payment, and balance flows.

## Validation executed

- `npm run lint`
- `npm run typecheck`
- `npm run test`
- `npm run build`
- `npm run check`

## Deploy (Vercel + Railway)

1. Create PostgreSQL on Railway (or any managed Postgres).
2. Set env vars in Vercel:
   - `DATABASE_URL`
   - `JWT_SECRET`
3. Build: `npm run prisma:generate && npm run build`
4. First deploy: run migrations, e.g. `npm run prisma:migrate -- --name init`
5. Optional: `npm run prisma:seed` for demo data (non-production only).

For Railway (app + DB), use the same `DATABASE_URL` / `JWT_SECRET` and run generate + migrate in the deployment pipeline.

## iOS phase 2 checklist

1. Add iOS platform on macOS: `npx cap add ios`.
2. Set `CAPACITOR_SERVER_URL` and run `npx cap sync ios`.
3. Validate login/session persistence, upload flows, and external link behavior.
4. Validate App Store privacy manifest and release signing requirements.
