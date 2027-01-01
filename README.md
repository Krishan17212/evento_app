# Evento

Live: https://krishan-evento.vercel.app

Event management app. Find events, book tickets with Stripe, get a QR ticket, or host your own event and sell tickets.

## Features

- Explore events with search, categories, date, price, format, city and sort filters
- Event pages with ticket types, quantity, schedule, map, FAQ and related events
- Stripe Embedded Checkout (test mode), promo codes, free registration
- QR tickets, add to calendar (.ics), transfer to a friend, refunds by policy
- Saved events and a waitlist for sold out events
- 4 step create / edit wizard with cover upload (UploadThing), agenda, tiers and promo codes
- Organizer dashboard: revenue, tickets, views, conversion, 14 day chart, Stripe balance
- Orders page with search, filters, refunds, check-in and CSV export
- Door check-in with the phone camera or a typed code
- Light and dark mode, Motion animations

## Stack

Next.js 16 (Cache Components), React 19, TypeScript, Tailwind CSS 4, shadcn/ui (Base UI), Motion, Clerk, Neon Postgres + Prisma 7, Stripe, UploadThing, zod, react-hook-form.

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in the keys
npm run db:migrate           # creates the tables on Neon
npm run db:seed              # optional demo events
npm run dev
```

Open http://localhost:3000.

### Keys you need

| Key | Where |
| --- | --- |
| `DATABASE_URL`, `DIRECT_URL` | Neon console > Connect (pooled and direct urls) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk dashboard > API keys |
| `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe dashboard in test mode > API keys |
| `UPLOADTHING_TOKEN` | UploadThing dashboard > API keys |
| `NEXT_PUBLIC_SERVER_URL` | `http://localhost:3000` locally, your site url in production (Stripe sends buyers back to it) |

Webhooks are optional locally. Users are created on their first visit and orders are created when Stripe sends the buyer back, so everything works without them. In production add `/api/webhook/stripe` (event `checkout.session.completed`) and optionally `/api/webhook/clerk`.

### Test payments

Use `4242 4242 4242 4242` with any future date and any CVC. `4000 0000 0000 0002` shows a declined card.

## Project structure

- `src/app` routes: `(auth)` sign in and up, `(root)` the site, `api` for webhooks, uploads, ics and csv
- `src/components` UI by area (home, event, create, dashboard, orders, tickets, checkout), `ui` has the shadcn base
- `src/lib/actions` server actions for events and orders
- `src/lib/queries` read helpers used by the pages
- `src/lib/orders.ts` creates orders and fulfills Stripe checkouts
- `prisma` schema, migrations and the seed script

## API routes

- `GET /api/events/:id/ics` calendar file for a published event
- `GET /api/orders/export` organizer orders as csv, takes `event`, `status` and `q` like the orders page
- `POST /api/webhook/stripe` fulfills the order when a checkout completes
- `POST /api/webhook/clerk` keeps db users in sync with Clerk (optional)
- `/api/uploadthing` cover image uploads

## Tests

Unit tests sit next to the code as `*.test.ts`. They run on vitest in a node environment, with Prisma, Stripe and Clerk mocked, so no keys or database are needed.

- `src/lib` utils, validators, orders and session helper
- `src/lib/actions` server actions for events and orders
- `src/lib/queries` read helpers
- `src/app/api` webhooks, ics, csv export and the upload check
- `src/components/layout` which nav link is active

## Scripts

- `npm run dev` start the dev server
- `npm run build` production build
- `npm run lint` eslint
- `npm test` vitest, runs the unit tests for utils, validators, orders, server actions and api routes
- `npm run db:migrate` / `db:deploy` / `db:seed` / `db:studio` Prisma
