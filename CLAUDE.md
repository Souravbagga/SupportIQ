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
- Never push; the user pushes (public repo).

## Commands
_To be filled in during Module 1.1._
