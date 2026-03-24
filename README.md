# App Vendas (POC)

Proof-of-concept platform for clothing resale operations:

- **Admin:** product/variant inventory, stock adjustments, orders, status updates, payments, reseller balances, dashboard overview
- **Reseller:** catalog, cart/checkout, order history, balance and payment history, dashboard-style panel
- **Variant-level stock:** `Product → Size → Color → Quantity`

All **user-facing UI copy** is in **Brazilian Portuguese (pt-BR)**. Application code and this README are in **English**.

## Stack

- Next.js (App Router)
- Prisma + PostgreSQL
- JWT cookie authentication (`httpOnly`)
- Tailwind CSS
- Zod for request validation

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

### Balance

- `getResellerBalance` returns:

  ```ts
  { totalOrders, totalPayments, currentBalance }
  ```

- Formula: **`currentBalance = totalOrders - totalPayments`** (non-cancelled orders only for `totalOrders`).

### Logging

- `src/lib/logger.ts` exposes `logEvent(event, payload)` — one JSON line per event on stdout (order created, status changed, stock updated, payment registered).

## UI (POC)

- **Sidebar navigation** for admin (`src/app/admin/layout.tsx`) and reseller (`src/app/reseller/layout.tsx`) areas.
- **Catalog:** product image, name, variant count, total stock, reseller price range, **Adicionar ao Carrinho**, quantity capped by available stock.
- **Order status:** colored badges (yellow / blue / green / red) with labels: Pendente, Preparando, Enviado, Cancelado.
- **Reseller panel** (`/reseller/balance`): Saldo Atual, Pedidos recentes, Histórico de pagamentos.
- **Admin dashboard** (`/admin/dashboard`): recent orders, revendedoras com saldo devedor, produtos mais vendidos.

## Database models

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

## Local setup

1. Install dependencies: `npm install`
2. Configure environment: copy `.env.example` to `.env`
   - Set `DATABASE_URL` and `JWT_SECRET`
3. Generate Prisma client: `npm run prisma:generate`
4. Create database schema: `npm run prisma:migrate -- --name init`
5. Seed demo data: `npm run prisma:seed`
6. Start app: `npm run dev`

Demo users (from seed):

- Admin: `admin@appvendas.com` / `admin123`
- Reseller: `reseller@appvendas.com` / `reseller123`

## Validation executed

- `npm run lint`
- `npm run build`

## Deploy (Vercel + Railway)

1. Create PostgreSQL on Railway (or any managed Postgres).
2. Set env vars in Vercel:
   - `DATABASE_URL`
   - `JWT_SECRET`
3. Build: `npm run prisma:generate && npm run build`
4. First deploy: run migrations, e.g. `npm run prisma:migrate -- --name init`
5. Optional: `npm run prisma:seed` for demo data (non-production only).

For Railway (app + DB), use the same `DATABASE_URL` / `JWT_SECRET` and run generate + migrate in the deployment pipeline.
