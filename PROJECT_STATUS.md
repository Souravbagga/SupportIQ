# Project Status

_Last updated: 2026-12-27_

## Current state

- **Phase:** 1, Foundation
- **Module:** 1.2 Design system, **built and tested, waiting for your review in the browser**
- **Next step:** User reviews the landing page, /login, /signup, /dev/ui and /dev/ui/shell on their own dev server. After approval: Module 1.3 (login), which needs the Supabase cloud keys in `.env.local`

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

- **Module 1.2 Design system** (built 2026-12-27, awaiting review):
  - Design tokens in `src/app/globals.css`: indigo brand, cool grays, status colors, Geist fonts, radius and shadow scale (D-018)
  - 19 shadcn/ui components in `src/components/ui/` (Radix based), badge gains success/warning/info styles
  - Shared: `PageHeader`, `EmptyState`, `ErrorState`, `ListSkeleton`, `FormField` (React Hook Form + Zod), `ConfirmDialog`
  - Layout: `AppShell` (collapsible sidebar, mobile drawer, skip link), `SidebarNav` (unbuilt features shown as "Soon"), `UserMenu`, `WorkspaceBadge`
  - Previews: `/dev/ui`, `/dev/ui/shell` (404 in production)
  - Public pages: landing page with a top bar (Log in / Sign up), plus `/login` and `/signup` placeholders that say accounts are "Coming soon" and link to the app preview in development
  - Tests: 24 unit/component tests; 16 Playwright tests incl. axe accessibility checks on desktop + mobile

## Phase 1 progress

| Module                     | Status      |
| -------------------------- | ----------- |
| 1.1 Project setup          | Done        |
| 1.2 Design system          | In review   |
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
