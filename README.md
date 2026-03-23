# App Vendas MVP

MVP for clothing resale operations with:

- Admin: product/variant inventory, orders, status updates, payments
- Reseller: login, catalog, cart/checkout, order history, debt tracking
- Variant-level stock: `Product -> Size -> Color -> Quantity`

## Stack

- Next.js (App Router)
- Prisma + PostgreSQL
- JWT cookie authentication
- Tailwind CSS

## Project structure

- `src/app` pages and API routes
- `src/components` reusable UI components
- `src/server/db` Prisma client
- `src/server/services` business logic (orders, balances)
- `src/lib` auth and API helpers
- `prisma` schema and seed

## Database models

- `User` (`ADMIN`, `RESELLER`)
- `Product`
- `ProductVariant` (size, color, stock, resellerPrice)
- `Order`
- `OrderItem` (variant reference + price snapshot)
- `Payment`

## API routes

- Auth: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- Catalog: `GET /api/products`
- Admin:
  - `POST /api/admin/products`
  - `PATCH /api/admin/products/:id`
  - `POST /api/admin/products/:id/image`
  - `POST /api/admin/products/:id/variants`
  - `GET /api/admin/orders`
  - `PATCH /api/admin/orders/:id/status`
  - `GET /api/admin/resellers`
  - `GET /api/admin/resellers/:id/balance`
  - `POST /api/admin/payments`
- Reseller:
  - `POST /api/reseller/orders`
  - `GET /api/reseller/orders`
  - `GET /api/reseller/balance`

## Local setup

1. Install dependencies:
   - `npm install`
2. Configure environment:
   - copy `.env.example` to `.env`
   - set `DATABASE_URL` and `JWT_SECRET`
3. Generate Prisma client:
   - `npm run prisma:generate`
4. Create database schema:
   - `npm run prisma:migrate -- --name init`
5. Seed demo data:
   - `npm run prisma:seed`
6. Start app:
   - `npm run dev`

Demo users created by seed:

- Admin: `admin@appvendas.com` / `admin123`
- Reseller: `reseller@appvendas.com` / `reseller123`

## Validation executed

- `npm run lint` (pass)
- `npm run build` (pass)

## Deploy (Vercel + Railway)

1. Create PostgreSQL database on Railway.
2. Set env vars in Vercel project:
   - `DATABASE_URL`
   - `JWT_SECRET`
3. Configure build command:
   - `npm run prisma:generate && npm run build`
4. Configure post-deploy migration step:
   - `npm run prisma:migrate -- --name init` (first deploy)
5. Optionally seed production demo data:
   - `npm run prisma:seed`

For Railway full deploy (app + db), set the same env vars and run the same migrate/generate commands in the service pipeline.
