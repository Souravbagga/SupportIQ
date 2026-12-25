# SupportIQ

AI-powered, multi-tenant customer support platform: shared inbox, tickets, knowledge base, an embeddable AI chat widget with human handoff, agent copilot, SLAs, automation and analytics.

> **Status:** early development (Phase 1: foundation). See [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Auth, Postgres + RLS, pgvector, Realtime, Storage) · OpenAI · Vercel

Architecture and decisions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DECISIONS.md](docs/DECISIONS.md).

## Getting started

### Prerequisites

- Node.js 24+
- pnpm (`npm install -g pnpm`, or `corepack enable pnpm` from an admin shell)
- Docker Desktop (for the local Supabase stack)

### Setup

```bash
pnpm install
pnpm db:start                 # starts local Supabase (first run downloads images)
cp .env.example .env.local    # then fill in the keys printed by `pnpm supabase status`
pnpm dev                      # http://localhost:3000
```

Full details for every variable: [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md).

## Scripts

| Command             | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `pnpm dev`          | Start the dev server                              |
| `pnpm build`        | Production build                                  |
| `pnpm lint`         | ESLint                                            |
| `pnpm format`       | Format all files with Prettier                    |
| `pnpm format:check` | Check formatting (CI)                             |
| `pnpm typecheck`    | Generate route types and run the TypeScript check |
| `pnpm test`         | Unit and component tests (Vitest)                 |
| `pnpm test:e2e`     | End-to-end tests (Playwright, port 3456)          |
| `pnpm db:start`     | Start local Supabase                              |
| `pnpm db:stop`      | Stop local Supabase                               |
| `pnpm db:reset`     | Recreate the local DB from migrations + seed      |
| `pnpm db:test`      | Database tests (pgTAP, needs the DB running)      |
| `pnpm db:types`     | Regenerate `src/types/database.ts` from local DB  |

First-time E2E setup: `pnpm exec playwright install chromium`.

## Project structure

```
src/app/         routes (App Router)
src/components/  shared UI
src/features/    one folder per domain (actions, queries, schemas, components)
src/lib/         supabase clients, env validation, utilities
supabase/        config, migrations, pgTAP tests, seed
e2e/             Playwright tests
docs/            architecture, decisions, plans, schema
```
