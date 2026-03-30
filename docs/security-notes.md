# Security Notes

## Dependency audits

- Run `npm audit --audit-level=high` regularly; CI should keep audits enabled for high-severity issues.

## Mobile delivery

- The Android shell uses **Capacitor** with a remote WebView URL (`capacitor.config.ts`). There is **no** service-worker / Workbox layer in this app.
