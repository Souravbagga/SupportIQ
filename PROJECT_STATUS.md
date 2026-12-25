# Project Status

_Last updated: 2026-12-25_

## Current state

- **Phase:** 1, Foundation
- **Module:** 1.1 Project setup, **in progress** (code done and verified; database and deploy steps blocked on prerequisites)
- **Next step:** Install Docker (or choose the cloud-only option), run `pnpm db:test`, deploy to Vercel, check that CI is green after the first push, then start Module 1.2

## Done

- Handover reviewed: [docs/HANDOVER_REVIEW.md](docs/HANDOVER_REVIEW.md)
- Decisions: [docs/DECISIONS.md](docs/DECISIONS.md) · Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Plan: [docs/PHASE_1_PLAN.md](docs/PHASE_1_PLAN.md)
- Module 1.1 (partial):
  - Next.js 16.5 scaffold (App Router, `src/`, Turbopack, Cache Components on), strict TypeScript, Tailwind v4
  - Prettier + ESLint, `.gitattributes` (LF line endings)
  - Env validation: `src/lib/env.schema.ts`, `src/lib/env.ts`, `src/lib/env.server.ts`, `.env.example`
  - Supabase: CLI as a dev dependency, `supabase/config.jsonc`; clients in `src/lib/supabase/` (client, server, proxy, admin); `src/proxy.ts` refreshes sessions
  - Tests: Vitest + Testing Library (4 tests), Playwright smoke test (desktop + mobile), pgTAP smoke test (written, not yet run)
  - CI: `.github/workflows/ci.yml` (lint, format, typecheck, unit, build, e2e; pgTAP in a separate job)
  - Docs: README, ENVIRONMENT.md, CLAUDE.md commands

## Phase 1 progress

| Module                     | Status      |
| -------------------------- | ----------- |
| 1.1 Project setup          | In progress |
| 1.2 Design system          | Not started |
| 1.3 Authentication         | Not started |
| 1.4 Multi-tenant workspace | Not started |
| 1.5 Onboarding             | Not started |

### Module 1.1 remaining

- [ ] Run pgTAP locally (`pnpm db:start` + `pnpm db:test`): needs Docker
- [ ] First CI run green on GitHub: happens after the user pushes
- [ ] Vercel deploy against the cloud dev Supabase project (P3, P4)
- [ ] `pnpm db:types` once the first migration exists (Module 1.3)

## Prerequisites

| #   | Item                            | Status                                        |
| --- | ------------------------------- | --------------------------------------------- |
| P1  | pnpm                            | Done (12.30.1, installed via npm, user-level) |
| P2  | Docker Desktop (WSL2)           | Pending (see the RAM note under Known issues) |
| P3  | Supabase cloud dev project      | Pending                                       |
| P4  | Vercel linked to the repo       | Pending                                       |
| P5  | Resend account (+ domain later) | Pending (needed in 1.3)                       |

## Known issues

- Dev machine has 8 GB RAM, with about 1.5 GB free during work. Node tools occasionally crashed with native out-of-memory errors; reruns succeeded. The full local Supabase stack in Docker may be too heavy.
- Other local apps occupy ports 3000, 3100, 3220 and 3301. E2E tests use 3456.
- `pnpm peers check` warns that `eslint-config-next`'s plugins declare ESLint ≤9 while ESLint 10 is installed. Lint runs fine; revisit when the plugins update.
