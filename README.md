# Dubai Emirate Gold

Gold-selling platform: gold bars, coins and jewellery with QR verification, ownership transfer, a worker referral programme, online gold investment and an admin panel.

| Part | Stack | Folder |
| --- | --- | --- |
| Website | Next.js 14 (App Router), Tailwind CSS | `apps/web` |
| API | NestJS 10, Prisma 5 | `apps/api` |
| Database | PostgreSQL 16 (Docker for local) | `docker-compose.yml` |

## Run it locally

Requirements: Node 20+, Docker.

```bash
npm install                      # installs both apps (npm workspaces)
cp .env.example apps/api/.env    # then edit JWT_SECRET; keep only the API lines
echo 'NEXT_PUBLIC_API_URL="http://localhost:4000/api"' > apps/web/.env.local

npm run db:up                    # starts Postgres on :5432
npm run db:migrate               # creates tables (name the first migration "init")
npm run db:seed                  # admin account, starter cities and products
# optional for testing prices: SEED_GOLD_RATE=30000 npm run db:seed

npm run dev:api                  # http://localhost:4000/api
npm run dev:web                  # http://localhost:3000
```

In development, OTP codes are printed in the API console instead of being sent by SMS.

## What is built (sprint 1)

**Database** (`apps/api/prisma/schema.prisma`): the full data model — users and roles, OTP, KYC, separate customer/worker terms, cities with worker limits, worker profiles and teams (max 5 direct), earnings wallet, commissions and payouts, products and individual pieces (serial, certificate, QR token), ownership history, transfers, scan log, sale points, gold rates, settings, feature locks, offers, orders, payments (with transaction ID), investor wallet, ledger and audit log.

**API**

| Method | Path | Who | What |
| --- | --- | --- | --- |
| POST | `/api/auth/otp` | public | Send OTP to a Pakistani mobile |
| POST | `/api/auth/register` | public | Customer, investor or worker sign-up (DOB, 18+ check, OTP, referral code, city limits, 5-member team limit) |
| POST | `/api/auth/login` | public | Mobile + password → JWT |
| GET/PATCH | `/api/users/me` | logged in | Profile, worker status/rank/code, investor balances |
| GET | `/api/gold-rate` | public | Live buy/sell per gram for 24K/22K/21K/18K and per tola |
| GET | `/api/gold-rate/history?days=30` | public | Rate history for the chart |
| POST | `/api/gold-rate` | admin | Record a manual rate |
| PUT | `/api/gold-rate/settings` | admin | Buy/sell margins, price-lock time, manual override |
| GET | `/api/products?category=BAR` | public | Products with live price, stock and lock message |
| GET | `/api/products/:slug` | public | One product |
| GET | `/api/feature-locks` | public | Locked sections/categories/products and their messages |
| POST/PATCH | `/api/admin/products` | admin | Create/edit products |
| POST | `/api/admin/products/:id/items` | admin | Create pieces with serial, certificate number and QR token |
| GET/PUT | `/api/admin/feature-locks` | admin | Lock Investor, Coins, Bars or a product with a custom message |
| GET | `/api/verify/:code` | public | Verify by serial, certificate number or QR token; owner name masked; every scan logged |

**Website**: emerald and gold theme (client's scheme), header with live rate strip, home page, shop with category tabs and lock messages, verify page with Verified / Not found / Lost-stolen states.

## Next sprints

1. Checkout and payments (JazzCash/Easypaisa/bank transfer with transaction ID, price lock, delivery/service/tax charges), order management, ownership on purchase.
2. Customer area: My Gold, ownership transfer with OTP on both sides, report lost.
3. Worker area: activation purchase, dashboard, team view (5 direct, counts only beyond), commission engine (1% / 0.2%, first sale only), earnings wallet, payouts.
4. Investor area: deposits/withdrawals, buy/sell gold at live rate, ledger.
5. Admin panel UI, KYC, sale points map, location-based offers, reports.
6. Gold price feed integration (once the client picks a source), SMS gateway, file uploads, deployment.

## Placeholders to replace

Logo (`apps/web/components/Logo.tsx`), hero video/photo, footer contact details, terms text, real city limits and products.
