# Personal Shopping & Deal Finder Agent

Household wish list. Shoppers record a target price and the offers they actually saw (store, price, URL, stock). The server picks the lowest in-stock price, writes a notification when that price is at or under the target, and drafts a buy note. It does not scrape stores and it does not check out.

The app is Next.js 15 with Prisma and SQLite. It does not call paid APIs and it does not use Redis. A `PRICE_CHECK` job re-reads offers already saved. That job is the hook for a future price API.

Website: https://imrandev.bd

## Features

- **Target in cents.** Every product has a target price stored as an integer number of cents. Comparisons use that integer. A price of 4150 is at or under a target of 4500. There is no floating-point rounding in the decision.
- **Lowest in-stock offer.** The winner is the in-stock offer with the smallest price. Ties go to the offer seen earlier. An out-of-stock row can raise the historical peak, which is how a drop is measured, but it cannot be recommended.
- **Real alert.** When you save an offer, the server compares it with the product target and with every active watch threshold. If the in-stock price is at or under either number, and deal watch is on, a notification is written for the owner.
- **Buy note.** Draft a note from the current winner. It names the store, the price, how it sits against the target, and the URL you saved. You can edit the wording before you act on it.
- **Job queue for later APIs.** PRICE_CHECK jobs sit in the Job table. npm run jobs and the admin Run pending jobs button process them. Today the worker re-checks stored offers. It is the hook for a price API later, not a scraper.
- **Household roles.** Shoppers see their own products. Staff can work the household lists and the admin console, except deleting users and editing roles. Admins can do both. Every sensitive change is written to the audit log.

## Install on Windows

Use Node.js 20 or newer and PowerShell.

```powershell
cd C:\Users\USER\Documents\future950\apps\shopping-deal-finder
copy .env.example .env
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

Open http://localhost:3000.

`npm install` runs `prisma generate`. If the client is missing, run `npx prisma generate` yourself.

### Environment

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | SQLite URL. `file:./dev.db` is stored at `prisma/dev.db`. |
| `AUTH_SECRET` | HMAC secret for the httpOnly session cookie. Use at least 32 characters. |
| `NEXT_PUBLIC_APP_URL` | Public origin for metadata, sitemap, and JSON-LD. |

`.env.example` lists the same keys. The checked-in `.env` is a local development file. Do not point production at the sample `AUTH_SECRET`.

### Migrate and seed

This project uses SQLite and `prisma db push` rather than a hosted migration service.

```powershell
npx prisma db push
npx prisma db seed
```

`db push` creates or updates `prisma/dev.db`. The seed resets workspace data and loads the demo accounts, a household wish list (several offers under target), blog posts, pricing, and two pending `PRICE_CHECK` jobs.

### Development and production

```powershell
npm run dev
npm run build
npm run start
npm run jobs
```

- `npm run dev` starts the Next.js dev server.
- `npm run build` then `npm run start` runs the production server.
- `npm run jobs` processes pending rows in the `Job` table. The admin job monitor has the same processor behind **Run pending jobs**.

Money is integer cents. A form field of `41.50` is stored as `4150`.

## Credentials

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | admin@dealfinder.test | Admin12345! |
| STAFF | staff@dealfinder.test | Staff12345! |
| USER | user@dealfinder.test | User12345! |

New registrations join as USER and see only their own products. Staff can work every list and the admin console. Staff cannot delete users or edit roles. Admins can.

The seeded wish list belongs to Maya Chen (`user@dealfinder.test`). North Market skillet, Hearth Supply throw, City Mile shoes, and Market Hall olive oil are in stock under their targets. Outlet Row is cheaper and out of stock, so it is not the best offer.

## How comparison works

- Best offer: lowest `priceCents` among offers with `inStock` true. Ties go to the earlier `seenAt`.
- Under target: that best price is less than or equal to `targetPriceCents`.
- Drop: highest saved price (including out-of-stock history) minus the best in-stock price.
- Alert: if deal watch is on, the owner wants notifications, and an in-stock offer is at or under the target or an active `PriceAlert` threshold, a notification is written. The same unread title is not duplicated.
- Buy note: drafted from the current best offer. It does not place an order.

`dealWatchEnabled` is a setting. Turning it off keeps the math and stops new notifications and automatic job enqueue.

## Structure

```text
prisma/schema.prisma     Data model
prisma/seed.ts           Demo household list
scripts/process-jobs.ts  Queue processor
src/app/(marketing)      Public site
src/app/(workspace)      Shopper list
src/app/admin            Admin console
src/lib/deals.ts         Best price, drop, under-target
src/lib/watch.ts         Notification comparison
src/lib/draft.ts         Buy note
src/middleware.ts        JWT cookie gate
```

## Routes

Public: `/`, `/about`, `/features`, `/pricing`, `/blog`, `/blog/[slug]`, `/contact`, `/login`, `/register`, `/privacy`, `/terms`.

Shopper: `/dashboard`, `/products`, `/products/new`, `/products/[id]`, `/alerts`, `/notes`, `/notifications`, `/profile`, `/settings`.

Admin: `/admin` plus users, roles, products, offers, alerts, notes, jobs, audit, settings, blog, media, notifications, testimonials, pricing, and messages.

CSV: `GET /api/export/products` (signed-in, `export.products`). Shoppers export their own rows. Staff and admins export every product. Amounts are cents.

## Honest limits

- No live retailer prices. Offers are what someone typed.
- `PRICE_CHECK` does not call the network. It re-compares stored offers.
- No checkout, no card vault, no email delivery of notifications (in-app only).
- Media records store a URL and metadata, not an uploaded file.
- SQLite is a single file. It is the right database for this app on one machine, not a multi-server deployment.
- There is no password-reset email. An admin can set a new password on the user page.

## Contact

Imran Ahmed
Email: me@imrandev.bd
GitHub: https://github.com/imranbru99
