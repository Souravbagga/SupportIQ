# Project Status

_Last updated: 2026-12-27_

## Current state

- **Phase:** 1, Foundation
- **Module:** 1.2 Design system, **in progress**
- **Next step:** Finish 1.2. The user reviews it in the browser. Then Module 1.3 (login), which needs the Supabase cloud keys in `.env.local`

## Done

- Handover reviewed: [docs/HANDOVER_REVIEW.md](docs/HANDOVER_REVIEW.md)
- Decisions: [docs/DECISIONS.md](docs/DECISIONS.md) · Architecture: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Plan: [docs/PHASE_1_PLAN.md](docs/PHASE_1_PLAN.md)
- **Module 1.1 Project setup** (completed 2026-12-27):
  - Next.js 16.5 scaffold (App Router, `src/`, Turbopack, Cache Components on), strict TypeScript, Tailwind v4
  - Prettier + ESLint, `.gitattributes` (LF line endings)
  - Env validation: `src/lib/env.schema.ts`, `src/lib/env.ts`, `src/lib/env.server.ts`, `.env.example`
  - Supabase: CLI as a dev dependency, `supabase/config.jsonc`; clients in `src/lib/supabase/` (client, server, proxy, admin); `src/proxy.ts` refreshes sessions
  - Tests: Vitest + Testing Library, Playwright smoke test (desktop + mobile), pgTAP smoke test (passes locally and in CI)
  - CI: `.github/workflows/ci.yml`, green on GitHub
  - Docs: README, ENVIRONMENT.md, CLAUDE.md commands
  - Vercel deploy moved to the end of Phase 1 (D-017)

## Phase 1 progress

| Module                     | Status      |
| -------------------------- | ----------- |
| 1.1 Project setup          | Done        |
| 1.2 Design system          | In progress |
| 1.3 Authentication         | Not started |
| 1.4 Multi-tenant workspace | Not started |
| 1.5 Onboarding             | Not started |
| Deploy to Vercel           | Not started |

## Prerequisites

| #   | Item                            | Status                                          | Needed by      |
| --- | ------------------------------- | ----------------------------------------------- | -------------- |
| P1  | pnpm                            | Done (12.30.1, installed via npm, user-level)   | —              |
| P2  | Docker Desktop (WSL2)           | Done, optional (local DB tests only, D-016/017) | —              |
| P3  | Supabase cloud project keys     | Pending (user has a Supabase account)           | 1.3            |
| P4  | Vercel linked to the repo       | Pending                                         | End of Phase 1 |
| P5  | Resend account (+ domain later) | Pending                                         | 1.3 / 1.4      |

## End-of-project tasks

- Combine all project docs into one plain-language "building journey" document that anyone can read to understand what was built and how.

## Known issues

- Dev machine has 8 GB RAM, with about 1.5 GB free during work. Node tools occasionally crashed with native out-of-memory errors; reruns succeeded.
- Other local apps occupy ports 3000, 3100, 3220 and 3301. E2E tests use 3456; use `pnpm dev --port 3500` for the dev server.
- `pnpm peers check` warns that `eslint-config-next`'s plugins declare ESLint ≤9 while ESLint 10 is installed. Lint runs fine; revisit when the plugins update.
