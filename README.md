# PayCheckout

A server-rendered checkout with multiple payment methods, built as a production-style fintech frontend.

**Live demo:** https://paycheckout-chi.vercel.app (test card `4242 4242 4242 4242` is approved, `4000 0000 0000 0002` is declined)

**Stack:** Next.js 16 (App Router, Partial Prerendering) · React 19 · MUI 9 · Fastify 5 BFF · Zod contracts shared end to end · Postgres + Drizzle · Vitest · GitHub Actions · Vercel + Neon

<p>
  <img src="docs/checkout-declined.png" alt="Checkout page showing a declined card with an inline error, payment method selector and order summary" width="640">
</p>

## What it shows

- **Rendering per route.** The cart is fully static. The checkout uses Partial Prerendering: a static shell paints instantly while the session streams in behind `<Suspense>`. The payment-methods catalog is cached with `"use cache"` and tagged for revalidation.
- **One contract, two apps.** Zod schemas in `packages/contracts` validate input in the Server Action (instant feedback) and again in the API (trust boundary). Types are inferred, never duplicated.
- **Payment safety.** Money is integer cents. Subtotals are computed server-side. A row lock (`SELECT … FOR UPDATE`) guarantees a session is never charged twice, which is covered by a concurrency test. Card data never leaves the request: responses and logs only hold masked references (`Visa •••• 4242`).
- **Real failure paths.** Declines return `402` with a reason, keep the session open and preserve what the customer typed so they can retry or switch method. Every attempt is recorded.
- **Accessible forms.** Labelled inputs, payment `autoComplete` hints, live formatting, `role="alert"` for errors only, keyboard-only flow.
- **Spec-driven with AI agents.** `SPEC.md` plus Claude Code subagents in `.claude/agents/` (architect → backend → frontend → devops → reviewer).

## Architecture

```
Browser ──► Next.js on Vercel ──server-to-server──► Fastify BFF on Render ──► Postgres on Neon
             Server Components + Server Actions       Zod validation + mock processor
                     └────────── @paycheckout/contracts ──────────┘
```

```
apps/
  web/        Next.js app (cart, checkout, receipt)
  api/        Fastify BFF (sessions, payments, Postgres or in-memory store)
packages/
  contracts/  Zod schemas + money helpers
.claude/agents/  architect, backend, frontend, devops, reviewer
```

## Run locally

Requires Node 22 and pnpm 10 (`corepack enable`).

```bash
pnpm install
cp .env.example apps/api/.env   # optional, defaults work
pnpm dev                        # API on :4000 (in-memory store), web on :3000
```

Open http://localhost:3000 and use the test data:

| Method | Input | Result |
|---|---|---|
| Card | `4242 4242 4242 4242`, any future expiry, any CVC | Approved |
| Card | `4000 0000 0000 0002` | Declined |
| Card | `4000 0000 0000 9995` | Insufficient funds |
| Mercado Pago | `anything@decline.test` | Rejected |
| Bank transfer | | Approved |

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Deploy

Everything below fits in the free tiers. Deploy in this order: database, API, web.

### 1. Database on Neon

1. Create a project at [neon.tech](https://neon.tech) and copy the **pooled** connection string.
2. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**, name `DATABASE_URL`, paste the string.
3. **Actions → Migrate database → Run workflow.** This applies `apps/api/drizzle/*.sql`.

To run it locally instead: `DATABASE_URL=... pnpm --filter @paycheckout/api db:migrate`.

### 2. API on Vercel

The API runs as one Vercel function. `apps/api/scripts/build-vercel.mjs` bundles Fastify, Drizzle and the contracts package into a single file using the Build Output API, and `apps/api/vercel.json` points Vercel at it.

1. At [vercel.com](https://vercel.com): **Add New → Project**, import this repo, and set **Root Directory** to `apps/api`.
2. Add `DATABASE_URL` (the Neon string). It's required here: serverless instances don't share memory, so the in-memory store would lose sessions.
3. Deploy, then check `https://<your-api>.vercel.app/health` returns `{"status":"ok"}`.

Prefer a long-running server? `render.yaml` deploys the same API from `apps/api/Dockerfile` to [Render](https://render.com) instead.

### 3. Web on Vercel

1. At [vercel.com](https://vercel.com): **Add New → Project**, then import this repo.
2. Set **Root Directory** to `apps/web`. Vercel detects Next.js and pnpm.
3. Add the environment variable `API_URL` = `https://<your-api>.vercel.app`.
4. Click **Deploy**. Every push to `main` redeploys, and every PR gets a preview URL.

### 4. CI

`.github/workflows/ci.yml` runs on every push and PR: typecheck, lint, unit and API tests, the production build, and a Docker build plus smoke test of the API image.

## Roadmap

Idempotency keys, Playwright E2E in CI, OpenAPI docs from the Zod contracts, a Stripe adapter with webhooks, an es-AR locale and a Lighthouse budget. Details in [SPEC.md](SPEC.md).

## Author

Joaquín Navarre, Frontend Developer. [GitHub](https://github.com/JoacoNavarre)
