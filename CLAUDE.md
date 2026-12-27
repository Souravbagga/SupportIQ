# SupportIQ

Multi-tenant AI customer support SaaS (portfolio project). Next.js App Router + TypeScript + Tailwind v4 + Supabase (Auth, Postgres/RLS, pgvector, Realtime, Storage) + OpenAI. Deployed on Vercel.

## Read first

- `PROJECT_STATUS.md`: where we are and what's next
- `docs/ARCHITECTURE.md`: structure, tenant isolation, folder layout
- `docs/DECISIONS.md`: settled decisions; don't change them without asking
- `docs/PHASE_<n>_PLAN.md`: plan for the current phase
- `docs/HANDOVER.md`: original requirements

## Working rules

- One module at a time; never start the next phase without approval.
- Explain significant decisions simply before implementing. Give exact file paths.
- No fake data or pretend features. Label unbuilt items as "Coming soon".
- Security: every tenant table has `workspace_id` + RLS. Never rely on hidden UI. Server-validate all input with Zod.
- Use the user-scoped Supabase client by default. The service-role client only via `src/lib/supabase/admin.ts` (D-013).
- Schema changes only through `supabase/migrations`. Add pgTAP tests for every new RLS policy.
- A module is done only when tests pass. Then update `PROJECT_STATUS.md` (and `DATABASE_SCHEMA.md` when the schema changes).
- Don't add dependencies without explaining why.

## Git

- Small commits with a one-line message of a few words. No body, no co-author or Claude/AI attribution.
- **Ask before every commit.** The user reviews all code first; approval for one commit doesn't carry over to the next.
- Never push; the user pushes (public repo).

## Commands

pnpm only. Full list in `README.md`.

- `pnpm lint` · `pnpm format:check` · `pnpm typecheck` · `pnpm test` · `pnpm test:e2e` (port 3456): run all of them before saying a change works
- `pnpm db:start` / `pnpm db:reset` / `pnpm db:test` / `pnpm db:types`: local Postgres only, in Docker (D-016)
- `pnpm db:push`: apply migrations to the linked cloud project; the app itself runs against the cloud project

## Stack notes (verified against installed versions)

- Next 16: `src/proxy.ts` replaces middleware. `cacheComponents` is on, so anything that reads cookies or the session must sit inside `<Suspense>`. Bundled docs: `node_modules/next/dist/docs/` (see `AGENTS.md`).
- Supabase keys: publishable (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) + secret (`SUPABASE_SECRET_KEY`). Server auth checks use `getClaims()`/`getUser()`, never `getSession()`.
- Env vars validated in `src/lib/env.ts` (public) and `src/lib/env.server.ts` (server-only).
- Dev machine has 8 GB RAM; avoid running several heavy tools at once.

@AGENTS.md
