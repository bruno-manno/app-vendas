# Technical Audit Report

## 1) Project architecture

- Monolithic Next.js App Router application combining UI and API route handlers.
- Business logic mostly centralized in `src/server/services`.
- Persistence uses Prisma (`src/server/db/client.ts`) and PostgreSQL (`prisma/schema.prisma`).
- Authentication is JWT-in-cookie with role/store scoping.

## 2) Folder structure

- `src/app`: pages + API handlers.
- `src/server/services`: domain/business workflows.
- `src/server/validation`: Zod schemas and parsing helpers.
- `src/lib`: shared auth/api/logger utilities.
- `prisma`: schema, migrations, seed.
- `.github/workflows`: CI.

## 3) Main modules and responsibilities

- Auth/session: `src/lib/auth/*`
- API wrappers and response mapping: `src/lib/api.ts`, `src/lib/api/withRole.ts`
- Services: orders, products, variants, balances, dashboard, users in `src/server/services/*`

## 4) Data models

- Core entities: `Store`, `User`, `Product`, `ProductVariant`, `Order`, `OrderItem`, `Payment`.
- Strong tenant boundary by `storeId`.

## 5) API endpoints/services

- Auth (`/api/auth/*`), admin (`/api/admin/*`), reseller (`/api/reseller/*`), catalog (`/api/products`), public pages (`/catalog/*`, `/p/*`).

## 6) External dependencies

- Next.js 16, React 19, Prisma 5, Zod 4, jsonwebtoken, bcryptjs, Tailwind 4.

## 7) Configuration/env

- Uses `.env` with required `DATABASE_URL` + `JWT_SECRET`.
- Existing helper required presence but lacked schema-level validation and strength checks.

## 8) Docker/deployment/CI

- No Dockerfile present.
- CI had lint/typecheck/build but no tests/security scanning.

## Problems found

### High

- Internal operational details exposed in some API errors (`auth/login`).
- Upload endpoint validated MIME but not binary signature.
- Unbounded list endpoints (orders/payments/resellers/catalog) could return large payloads.

### Medium

- Inconsistent error handling contracts across routes.
- JWT verification not constrained by issuer/audience/algorithm.
- No global request-size guard for JSON endpoints.
- Dashboard balance calculation had N+1 behavior.
- Missing automated tests.

### Low

- Module boundaries still mixed in some infra-heavy handlers.
- Logging structure existed but lacked level/context conventions and redaction helper.

## Prioritized improvements

1. Standardize safe error responses and centralize mapping.
2. Harden auth/session and environment validation.
3. Add request protections (size limits, origin checks, rate limiting).
4. Enforce stronger input validation (IDs, pagination, URL/path formats).
5. Add pagination and optimize dashboard aggregation path.
6. Introduce Vitest coverage for validation/security-critical logic.
7. Extend CI and README for production readiness.

## Suggested final structure

- `src/core`: domain errors/types
- `src/config`: env schema + runtime config
- `src/server/repositories`: data access abstractions
- `src/server/services`: business orchestration
- `src/server/http`: request/response guards and helpers
- `src/server/validation`: DTO schemas
- `src/lib`: framework-agnostic shared utilities
