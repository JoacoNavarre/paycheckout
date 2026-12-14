# PayCheckout: Spec

## Goal

A production-style checkout that shows how to build payments UI with server rendering: a fast static cart, a checkout page that streams per-session data, multiple payment methods with fees, safe declines and retries, and no double charges.

## Architecture

```
Browser ──► Next.js (Vercel) ──server-to-server──► Fastify BFF (Render) ──► Postgres (Neon)
              │  Server Components + Server Actions        │  Zod validation, mock processor
              └──── @paycheckout/contracts (Zod) ──────────┘
```

The browser never calls the API directly. Server Actions validate input with the shared contract, then call the BFF.

## Routes and rendering

| Route | Strategy | Why |
|---|---|---|
| `/` cart | Static (prerendered at build) | Same for everyone, served from the CDN |
| `/checkout/[sessionId]` | Partial Prerender: static shell + streamed content in `<Suspense>` | Heading and skeleton paint instantly; session data is per-customer |
| Payment methods catalog | `"use cache"` + `cacheLife("minutes")` + `cacheTag("payment-methods")` | Shared and rarely changes |
| Session | Uncached fetch | Changes on every attempt |

## API

| Method | Path | Success | Errors |
|---|---|---|---|
| GET | `/health` | 200 | |
| GET | `/payment-methods` | 200 `{ data: PaymentMethod[] }` | |
| POST | `/checkout/sessions` | 201 `{ data: CheckoutSession }` | 400 |
| GET | `/checkout/sessions/:id` | 200 `{ data: CheckoutSession }` | 404 |
| POST | `/checkout/sessions/:id/pay` | 200 `{ data, attempt }` | 400 invalid, 402 declined, 404, 409 already paid, 422 method unavailable |

Schemas live in `packages/contracts/src/index.ts`. The subtotal is always computed server-side.

## Data model

- `checkout_sessions`: id, status (`open` | `paid`), currency, items (jsonb), subtotal, created_at
- `payment_attempts`: id, session_id → sessions, method, status (`approved` | `declined`), reference (masked), decline_reason, fee, created_at

A pay request locks the session row (`SELECT … FOR UPDATE`) so two concurrent requests can't both charge.

## Test data

| Input | Result |
|---|---|
| Card `4242 4242 4242 4242` | Approved |
| Card `4000 0000 0000 0002` | `card_declined` |
| Card `4000 0000 0000 9995` | `insufficient_funds` |
| Any past expiry / bad Luhn | `expired_card` / `invalid_number` |
| Mercado Pago `*@decline.test` | `account_rejected` |
| Bank transfer | Approved |

## Roadmap (next tasks for the agents)

1. **Idempotency keys**: `Idempotency-Key` header on `/pay`, stored per session, replayed responses. (backend)
2. **Playwright E2E in CI**: cart → decline → retry → receipt, run against the built apps. (devops, frontend)
3. **OpenAPI docs**: generate from the Zod contracts, serve at `/docs`. (backend)
4. **Real gateway adapter**: Stripe test mode behind the `processPayment` signature, with webhooks. (architect first)
5. **Spanish (es-AR) locale** with `Intl` formatting already in place. (frontend)
6. **Lighthouse CI budget**: LCP < 2.0s, CLS < 0.05 on `/` and `/checkout/[id]`. (devops)
