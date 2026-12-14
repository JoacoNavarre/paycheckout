# PayCheckout

Server-rendered checkout with multiple payment methods. pnpm monorepo:

- `packages/contracts`: Zod schemas and money helpers shared by both apps. Source of truth for the API contract.
- `apps/api`: Fastify 5 BFF. In-memory store by default, Postgres (Drizzle) when `DATABASE_URL` is set.
- `apps/web`: Next.js 16 App Router + MUI 9, with `cacheComponents` (Partial Prerendering) on.

## Commands

```bash
pnpm install
pnpm dev          # api on :4000, web on :3000
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

## Workflow

Use the subagents in `.claude/agents/` in this order: `architect` (spec + contracts) → `backend` → `frontend` → `devops` (if infra changes) → `reviewer`. Commit after each task.

## Conventions

- Money is integer cents. Use `formatMoney`, `feeFor` and `subtotalOf` from contracts.
- Never expose raw card data. Masked references only.
- MUI 9: styles go in `sx`; system props like `fontWeight={600}` no longer exist.
- Next 16: read `apps/web/AGENTS.md` before writing Next.js code.
