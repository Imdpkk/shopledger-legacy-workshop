# ShopLedger contributor guide

## Tech stack

- Node.js CommonJS application using Express 4 and body-parser.
- Browser UI: vanilla HTML, CSS, and JavaScript in `public/`.
- Persistence: `data/db.json`, accessed by `lib/store.js`.
- Tests: Node's built-in `node:test` and `node:assert` modules.

## Module map

- `server.js` serves the UI, mounts API routes, and renders invoices.
- `routes/` handles products, orders, customers/Khata, and reports/pricing endpoints.
- `lib/` contains order, inventory, pricing/tax/coupon, invoice, date, ledger, report, and storage logic.
- `config.js` holds shop details, tax slabs, coupon rules, and defaults.
- `public/` contains the POS and reporting interface.
- `data/db.json` is the application data store.
- `test/` contains isolated characterization and regression tests.

## Commands

- `npm start` — run the application.
- `node --test` — run the test suite using Node's built-in test runner.

## Rules

1. Write characterization tests first to pin the behavior under change.
2. Keep each ticket scoped to one module.
3. Tests must never read from or write to `data/db.json`; use in-memory data only.
4. Do not add dependencies.
