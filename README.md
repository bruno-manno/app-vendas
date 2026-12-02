# App Vendas (MVP)

Monorepo for a sales MVP:

- **frontend/** — Expo (React Native) client; all data via HTTP API.
- **backend/** — Node.js + Express REST API, Knex, PostgreSQL.
- **docker-compose.yml** — Postgres + API for local/production-like runs.
- **.github/workflows/ci.yml** — lint, tests, Docker image build, deploy placeholder.

User-facing UI copy is **Brazilian Portuguese (pt-BR)** where shown in the app. This README is in English.

## Architecture

```text
Expo app  --HTTP-->  Express API  --SQL-->  PostgreSQL
```

- **Auth:** JWT in `Authorization: Bearer` (15-minute expiry). Passwords hashed with bcrypt.
- **Cart:** One cart per user; checkout creates an `orders` row plus `order_items` with price snapshots, then clears the cart.

## Prerequisites

- Node.js **20+** and npm **10+**
- **Docker Desktop** (optional but recommended for Postgres + API via Compose)
- For physical devices, use your machine’s LAN IP in `EXPO_PUBLIC_API_URL` (not `localhost`).

## Environment variables

Copy [.env.example](.env.example) and adjust.

| Variable | Where | Purpose |
|----------|--------|---------|
| `DATABASE_URL` | `backend/.env` (local) / Compose | PostgreSQL connection string |
| `JWT_SECRET` | `backend/.env` / Compose | Secret for signing JWTs (never commit) |
| `PORT` | `backend/.env` | API port (default `4000`) |
| `CORS_ORIGIN` | `backend/.env` | Optional CORS origin(s); omit for permissive dev |
| `EXPO_PUBLIC_API_URL` | Expo / `frontend` | API base URL (e.g. `http://localhost:4000`; Android emulator often `http://10.0.2.2:4000`) |

## Local development (without Docker for Node)

1. Start PostgreSQL and create a database (e.g. `app_vendas`).
2. **Backend**

   ```bash
   cd backend
   cp .env.example .env   # set DATABASE_URL, JWT_SECRET, PORT
   npm install
   npx knex migrate:latest
   npx knex seed:run      # dev-only seed: catalog only, no demo user (the first account registered becomes admin)
   npm run dev
   ```

3. **Frontend**

   ```bash
   cd frontend
   npm install
   npx expo start
   ```

   Set `EXPO_PUBLIC_API_URL` (e.g. in a `frontend/.env` loaded by Expo) to match where the API listens.

## Docker Compose

From the repo root:

```bash
docker compose up --build
```

- Postgres: port **5432** (default user/password/db in [docker-compose.yml](docker-compose.yml)).
- Backend: **http://localhost:4000**

The backend image runs `knex migrate:latest` on startup, then `node src/server.js`. **Seeding** is not run automatically in production containers; use `knex seed:run` manually against a dev/staging database if needed.

## Scripts (root)

| Command | Description |
|---------|-------------|
| `npm run lint` | ESLint in workspaces that define `lint` |
| `npm run test` | Tests in workspaces that define `test` |
| `npm run format` | Prettier in workspaces that define `format` |

### Testing notes

- **Backend:** integration tests require `DATABASE_URL` (see `backend/jest.globalSetup.js`). Run Postgres locally or use Docker Compose before `npm run test -w backend`.
- **Frontend:** Jest uses `ts-jest` with a Node environment for small unit tests (e.g. `src/lib/format.test.ts`). Add `@testing-library/react-native` later if you want component tests; peer constraints may require matching `react-test-renderer` to your React version.

## CI/CD

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs:

1. **test** — `npm ci`, lint backend/frontend, Jest tests (Postgres service for backend integration tests).
2. **build** — `docker build` for `./backend`.
3. **deploy** — placeholder step on `main` pushes (replace with your host pipeline).

Mobile store binaries (EAS Build, etc.) are outside this workflow unless you add them.

## API overview

| Method | Path | Auth |
|--------|------|------|
| POST | `/auth/register` | No |
| POST | `/auth/login` | No |
| GET | `/products` | No |
| GET | `/products/:id` | No |
| GET | `/categories` | No |
| GET | `/categories/:id/products` | No |
| GET | `/cart` | JWT |
| POST | `/cart/add` | JWT |
| POST | `/cart/remove` | JWT |
| POST | `/checkout` | JWT |
| GET | `/orders` | JWT |

## Deployment (outline)

1. Run PostgreSQL (managed DB or container).
2. Set `DATABASE_URL`, `JWT_SECRET`, `PORT`, and tighten `CORS_ORIGIN` for your app origins.
3. Build and run the backend image (see [backend/Dockerfile](backend/Dockerfile)) behind HTTPS (reverse proxy or platform TLS).
4. Point the Expo app’s `EXPO_PUBLIC_API_URL` at the public API URL.

## Security notes

- Never commit `.env` files with real secrets.
- Rotate `JWT_SECRET` if leaked; tokens are short-lived (15 minutes).
- Use HTTPS in production; keep dependencies updated.

## License

Private project.
