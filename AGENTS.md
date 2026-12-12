# Repository guidance

npm workspaces monorepo. Install from the root (`npm install`); the root `package-lock.json` is the only lockfile.

- **frontend/** — Expo 55 (React Native), TypeScript. Prefer Expo SDK docs and project-local `node_modules` when behavior differs from generic RN tutorials. Use `npx expo install` for Expo-managed packages.
- **backend/** — Express 5 + Knex + PostgreSQL, CommonJS. Migrations and seeds live under `backend/db/`.
- Read framework docs in `node_modules` when APIs differ from training data.

## Commands (from the root)

| Task | Command |
|------|---------|
| Lint | `npm run lint` |
| Typecheck frontend | `npm run typecheck -w frontend` |
| Test frontend | `npm test -w frontend` |
| Test backend (needs PostgreSQL) | `npm test -w backend` |
| One backend test file | `npx jest src/errors.test.js` in `backend/` |
| Make an account admin | `npm run admin:grant -w backend -- email@example.com` |
| Build the API image | `docker build -f backend/Dockerfile .` |

## Database safety

- `npm run seed` **deletes every user and order**. Never run it, or `migrate:rollback`, against the development database unless the user asks.
- Backend tests only use `TEST_DATABASE_URL` (default: `app_vendas_test` on localhost) and refuse a database whose name does not end in `_test`. Keep that check.

## Backend conventions

- Errors are always `{ error: "CODE", message: "texto em pt-BR" }`, sent with `jsonError` / `validationError` from `src/lib/httpError.js`.
- Let unexpected errors reject: Express 5 forwards them to the error handler in `src/app.js`, which answers 500.
- Parse URL ids with `parseId` and bound numeric input with the constants in `src/lib/limits.js`, so that values never overflow a column.
- Roles are `buyer`, `reseller` and `admin`. No public route may grant `admin`.
- New routes need a validator, a test for the 401/403 cases, and a row in the README API table.
- Text shown to users is in pt-BR; code, comments and docs are in English.
