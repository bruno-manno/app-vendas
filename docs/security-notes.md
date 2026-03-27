# Security Notes

## Resolved dependency advisory path

- Advisory: `GHSA-5c6j-r48x-rmvq` (`serialize-javascript`).
- Previous vulnerable chain: `next-pwa` -> `workbox-webpack-plugin` -> `workbox-build` -> `rollup-plugin-terser` -> `serialize-javascript`.
- Mitigation applied: removed `next-pwa` entirely and migrated mobile delivery to Capacitor remote WebView.

## Current status

- `npm audit --audit-level=high` returns zero vulnerabilities after dependency cleanup.
- CI dependency audit remains enabled.
