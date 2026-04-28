# Beta Readiness Checklist

Run from repository root:

1. `npm run db:test:setup`
2. `npm run test`
3. `npm run lint`
4. Start API: `npm run dev --workspace backend`
5. Start app: `npm run start --workspace frontend`

Manual verification:

- API running: `GET /health` returns `{ "ok": true }`.
- DB connected: backend starts without knex/connection errors.
- Auth flow: register, login, forgot/reset password complete successfully.
- Orders flow: add cart item, checkout, and list user orders.
- UI stability: no red screen; user-facing error toast shown when API is offline.
- Runtime logs: no repeating unhandled promise or fatal console errors.
