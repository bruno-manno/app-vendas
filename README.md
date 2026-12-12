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
| `TEST_DATABASE_URL` | `backend/.env` | Database for the backend tests; its name must end in `_test` (default: `app_vendas_test` on localhost) |
| `JWT_SECRET` | `backend/.env` / root `.env` for Compose | Secret for signing JWTs (never commit). In production the API only starts with a random value of 32+ characters |
| `PORT` | `backend/.env` | API port (default `4000`) |
| `CORS_ORIGIN` | `backend/.env` | Optional CORS origin(s); omit for permissive dev |
| `EXPO_PUBLIC_API_URL` | Expo / `frontend` | API base URL (e.g. `http://localhost:4000`; Android emulator often `http://10.0.2.2:4000`) |

## Local development (without Docker for Node)

1. Start PostgreSQL and create a database (e.g. `app_vendas`).
2. **Backend**

   ```bash
   cd backend
   cp ../.env.example .env   # set DATABASE_URL, JWT_SECRET, PORT
   npm install
   npx knex migrate:latest
   npx knex seed:run      # dev-only: loads the catalog and DELETES existing users and orders
   npm run dev
   ```

   New accounts are always buyers. To get an admin, register in the app and run:

   ```bash
   npm run admin:grant -- you@example.com
   ```

3. **Frontend**

   ```bash
   cd frontend
   npm install
   npx expo start
   ```

   Set `EXPO_PUBLIC_API_URL` (e.g. in a `frontend/.env` loaded by Expo) to match where the API listens.

## Docker Compose

Set a strong `JWT_SECRET` in a `.env` file at the repo root (the API refuses to start without it), then:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"   # value for JWT_SECRET
docker compose up --build
```

To make a registered account admin:

```bash
docker compose exec backend node scripts/grant-admin.js you@example.com
```

- Postgres: port **5432** (default user/password/db in [docker-compose.yml](docker-compose.yml)).
- Backend: **http://localhost:4000**

The backend image runs `knex migrate:latest` on startup, then `node src/server.js`. **Seeding** is not run automatically and is refused in production. It deletes every user and order, so only use it on a database you can lose.

## Scripts (root)

| Command | Description |
|---------|-------------|
| `npm run lint` | ESLint in workspaces that define `lint` |
| `npm run test` | Tests in workspaces that define `test` |
| `npm run format` | Prettier in workspaces that define `format` |

### Testing notes

- **Backend:** integration tests need PostgreSQL. They create, migrate and **erase** the `TEST_DATABASE_URL` database; `DATABASE_URL` is never used, and a name that does not end in `_test` is refused. To start only the database: `docker compose up -d postgres`.
- **Frontend:** Jest uses `ts-jest` with a Node environment for small unit tests (e.g. `src/lib/format.test.ts`). Add `@testing-library/react-native` later if you want component tests; peer constraints may require matching `react-test-renderer` to your React version.

## CI/CD

[.github/workflows/ci.yml](.github/workflows/ci.yml) runs:

1. **test** — `npm ci`, lint backend/frontend, Jest tests (Postgres service for backend integration tests).
2. **build** — builds the API image (`docker build -f backend/Dockerfile .`), in parallel with the tests.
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
