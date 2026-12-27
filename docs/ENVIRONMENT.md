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

| Environment | Database                            | App                    |
| ----------- | ----------------------------------- | ---------------------- |
| Local app   | Cloud project `supportiq-dev`       | `pnpm dev`             |
| Local tests | Postgres only, in Docker (`:54322`) | `pnpm db:test`         |
| CI          | Postgres in Docker on GitHub runner | Placeholder env values |
| Dev (cloud) | Cloud project `supportiq-dev`       | Vercel deployment      |
| Production  | Separate Supabase project (Phase 4) | Vercel production      |

Why not the full local stack: the dev machine has 8 GB RAM (decision D-016).

## Local Postgres (tests only)

```bash
pnpm db:start            # Postgres only (first run downloads the image)
pnpm db:test             # pgTAP tests
pnpm db:reset            # rebuild from migrations + seed
pnpm db:stop             # stop
```

Tip: to stop Docker using too much RAM, create `C:\Users\<you>\.wslconfig` with:

```ini
[wsl2]
memory=2GB
```

then run `wsl --shutdown` and restart Docker Desktop.

## Cloud project

One-time link so the CLI knows which cloud project to use (asks you to log in):

```bash
pnpm supabase login
pnpm supabase link --project-ref <your-project-ref>
```

After that, `pnpm db:push` applies new migrations to the cloud project. The project ref is in your Supabase dashboard URL: `supabase.com/dashboard/project/<project-ref>`.

## Ports

Other local projects already use `:3000`, `:3100`, `:3220` and `:3301` on the main dev machine. `next dev` picks the next free port if `:3000` is taken. E2E tests always use `:3456` (override with `E2E_PORT`).
