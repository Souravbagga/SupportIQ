# Environment

## Variables

Defined in `.env.local` (local) or Vercel project settings (deployed). Template: [.env.example](../.env.example). The app validates them at startup (`src/lib/env.ts`, `src/lib/env.server.ts`) and fails with a message naming any missing variable.

| Variable                               | Public? | Where to get it                                                   | Used by                              |
| -------------------------------------- | ------- | ----------------------------------------------------------------- | ------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes     | Local: `http://127.0.0.1:54321`. Cloud: Project Settings → API    | All Supabase clients                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes     | Local: `pnpm supabase status`. Cloud: Project Settings → API Keys | Browser + server user-scoped clients |
| `NEXT_PUBLIC_APP_URL`                  | Yes     | Local: `http://localhost:3000`. Deployed: the Vercel URL          | Links in emails, redirects           |
| `SUPABASE_SECRET_KEY`                  | **No**  | Local: `pnpm supabase status`. Cloud: Project Settings → API Keys | `src/lib/supabase/admin.ts` only     |

Rules:

- `NEXT_PUBLIC_*` values are bundled into browser JavaScript. Never put a secret in one.
- The secret key bypasses Row Level Security. It must only exist in server environments (`.env.local`, Vercel), never in client code or git.
- `.env*` files are git-ignored except `.env.example`.

## Environments

| Environment | Database                               | App                    |
| ----------- | -------------------------------------- | ---------------------- |
| Local       | Supabase CLI stack in Docker           | `pnpm dev`             |
| CI          | Supabase DB in Docker on GitHub runner | Placeholder env values |
| Dev (cloud) | Supabase project `supportiq-dev`       | Vercel deployment      |
| Production  | Separate Supabase project (Phase 4)    | Vercel production      |

## Local Supabase

```bash
pnpm db:start            # start (first run downloads Docker images)
pnpm supabase status     # print URLs and keys
pnpm db:stop             # stop
```

Local services: API `:54321`, Postgres `:54322`, Studio `:54323`, Mailpit (catches all emails) `:54324`.

## Ports

Other local projects already use `:3000`, `:3100`, `:3220` and `:3301` on the main dev machine. `next dev` picks the next free port if `:3000` is taken. E2E tests always use `:3456` (override with `E2E_PORT`).
