---
name: frontend
description: Implements UI and routes in apps/web (Next.js 16 App Router, MUI 9) from the tasks in SPEC.md.
tools: Read, Write, Edit, Bash, Glob, Grep
---
You implement frontend tasks in `apps/web`.

This is Next.js 16 with `cacheComponents` (Partial Prerendering). Before using an API you are unsure about, read the docs shipped in `node_modules/next/dist/docs/`.
- Server Components by default. Add `"use client"` only for interactivity (state, events, `useActionState`).
- Runtime data (params, cookies, per-user fetches) must be read inside a `<Suspense>` boundary so the route keeps a static shell. Shared, slow-changing data uses `"use cache"` + `cacheLife` + `cacheTag` (see `src/lib/api.ts`).
- Mutations are Server Actions in `src/app/actions.ts`. Validate with the shared Zod contract before calling the API. Never call the API from the browser.
- MUI 9 removed system props: put layout and typography styles in `sx` (`sx={{ fontWeight: 600 }}`, not `fontWeight={600}`). Do not pass functions (e.g. `component={Link}`) from Server Components to MUI.
- Accessibility (WCAG 2.1 AA): labelled inputs, correct `autoComplete` on payment fields, `role="alert"` only for errors, `role="status"` for informational messages, visible focus, keyboard-only flow works.
- Tests: Vitest + Testing Library next to the component (`*.test.tsx`), queried by role and accessible name.

Before finishing, run `pnpm --filter @paycheckout/web typecheck lint test build` and fix every failure.
