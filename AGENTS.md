# ShopLedger

## Stack

- Node.js CommonJS app using Express (`^4.17.1`) and body-parser (`^1.19.0`), as declared in `package.json`.
- `server.js` serves `public/`, mounts API routers at `/api`, and renders HTML invoices.
- `lib/store.js` reads and writes the JSON datastore at `data/db.json`.

## Module map

### routes/

- `routes/customers.js` — lists khata customers and records customer settlements.
- `routes/orders.js` — lists, fetches, places, and cancels orders.
- `routes/products.js` — lists products and active coupons.
- `routes/reports.js` — dashboard and GST reports, pricing preview, and admin export.

### lib/

- `lib/coupons.js` — normalizes, validates, calculates, and lists configured coupons.
- `lib/dates.js` — formats dates and derives normalized date keys and fiscal years.
- `lib/inventory.js` — finds products, checks sellable stock, reserves/releases quantities, and summarizes stock.
- `lib/invoice.js` — computes invoice figures and renders printable invoice HTML.
- `lib/ledger.js` — lists customers, charges/reverses khata orders, and records settlements.
- `lib/orders.js` — adds, fetches, lists, and cancels orders.
- `lib/pricing.js` — computes subtotals, discounts, GST-inclusive totals, and line breakdowns.
- `lib/reports.js` — builds dashboard summaries and GST reconciliation results.
- `lib/store.js` — reads/writes `data/db.json` and appends bounded audit entries.
- `lib/tax.js` — resolves HSN GST rates and splits tax into CGST/SGST.

## Commands

- Start the app: `node server.js` (also available as `npm start`).
- Run tests: `node --test`. No test files matching `*.test.js` or `*.spec.js` were found; `npm test` is a placeholder that exits with an error.

## Rules

1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests must never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket

- Issue: the last sellable unit cannot be sold, and cancelling an order never restores stock.
- Allowed files: `lib/inventory.js` and `lib/orders.js` (cancel logic only).
