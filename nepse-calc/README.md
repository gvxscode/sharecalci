# NEPSE Share Calculator — Scaffold

A production-oriented starting point for a NEPSE buy/sell/portfolio calculator.
The financial engine is the heart of this and is fully tested. The rest is wired
to be extended, not finished.

## What's actually built and working

- **Charge engine** (`src/lib/nepse/engine.ts`) — buy, sell, CGT, ROI, break-even.
  Integer-paisa math, no float drift. 7 unit tests pass (`npm test`).
- **Config-driven rates** (`src/lib/nepse/config.ts`) — nothing hardcoded in logic.
- **Calculator UI** (`src/components/ShareCalculator.tsx`) — buy/sell tabs, live
  recompute, dark + light mode via CSS variables.
- **Prisma schema** (`prisma/schema.prisma`) — charge config, slabs, users,
  holdings, watchlist, quote cache. Seed in `prisma/seed.ts`.
- **Live-data adapter** (`src/lib/nepse/livedata.ts`) — provider interface with a
  safe manual-entry default.

## What you need to wire up (not done here)

- **Clerk auth** — `@clerk/nextjs` is in deps. Add middleware + `<ClerkProvider>`.
- **Live quotes** — implement a real `QuoteProvider`. See the big caveat below.
- **Admin panel** — CRUD over `ChargeConfig` / `CommissionSlab`. The schema and
  engine already read from config, so this is UI + protected routes only.
- **Portfolio / bonus calculators** — engine functions are reusable; build views.

## ⚠️ Live data caveat (read this)

NEPSE has **no official public API**. Live prices come from unofficial scrapers or
community APIs that break often and aren't suitable for guaranteeing "production"
accuracy. The app defaults to **manual price entry**, which always works. Treat
live data as best-effort, cache aggressively (`QuoteCache` table exists for this),
and never block a calculation on it.

## Verified rates (2025/26, post Jestha 1 2081 BS)

| Charge | Value |
|---|---|
| Broker commission (equity) | tiered: 0.36% / 0.33% / 0.31% / 0.27% / 0.24%, min Rs 10 |
| SEBON transaction fee | 0.015% of transaction amount |
| DP charge | Rs 25 flat, per scrip per transaction |
| CGT individual long-term (>365d) | 5% of net gain |
| CGT individual short-term (≤365d) | 7.5% of net gain |
| CGT institutional | 10% of net gain |

Commission already bundles the NEPSE exchange cut and SEBON regulatory fee — do
not add those again. Verify against your broker / SEBON before real use.

## Architecture

```
Browser (Next.js App Router, RSC + client calculator)
   │
   ├── /api/quote/[symbol]  ── QuoteProvider ── (community API | manual fallback)
   │                                              └── QuoteCache (Postgres)
   └── server actions / routes ── Prisma ── PostgreSQL (Supabase)
                                     │
                              ChargeConfig + Slabs (admin-editable)
   Auth: Clerk (edge middleware)
   Hosting: Vercel (app) + Supabase (db)
```

## Folder structure

```
src/
  app/
    layout.tsx, page.tsx, globals.css
    api/quote/[symbol]/route.ts
  components/ShareCalculator.tsx
  lib/nepse/
    config.ts      # rate table (typed seed defaults)
    engine.ts      # buy/sell/CGT/ROI/break-even  ← tested
    engine.test.ts
    livedata.ts    # quote provider interface
prisma/
  schema.prisma
  seed.ts
```

## Run it

```bash
npm install
npm test                 # verify the engine
npm run dev              # http://localhost:3000

# database (after setting DATABASE_URL to your Supabase Postgres)
npx prisma db push
npm run db:seed
```

## Testing plan

- **Engine**: unit tests lock slab boundaries, min commission, CGT on profit,
  no-CGT-on-loss, short vs long term. Add boundary cases at exactly Rs 500,000 etc.
- **API**: mock `QuoteProvider`, assert 204 fallback path.
- **E2E** (add Playwright): enter trade → assert net receivable + break-even render.

## Deployment

1. Push to GitHub, import into Vercel.
2. Provision Supabase Postgres, set `DATABASE_URL` (pooled) + `DIRECT_URL`.
3. Add Clerk keys (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`).
4. `prisma generate` runs on build; run `db push` + seed once against prod.
