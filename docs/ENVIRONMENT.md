# Environment

## Variables

Defined in `.env.local` (local) or Vercel project settings (deployed). Template: [.env.example](../.env.example). The app validates them at startup (`src/lib/env.ts`, `src/lib/env.server.ts`) and fails with a message naming any missing variable.

| Variable                               | Public? | Where to get it                                          | Used by                              |
| -------------------------------------- | ------- | -------------------------------------------------------- | ------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes     | Cloud project: Project Settings → API                    | All Supabase clients                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes     | Cloud project: Project Settings → API Keys               | Browser + server user-scoped clients |
| `NEXT_PUBLIC_APP_URL`                  | Yes     | Local: `http://localhost:3000`. Deployed: the Vercel URL | Links in emails, redirects           |
| `SUPABASE_SECRET_KEY`                  | **No**  | Cloud project: Project Settings → API Keys               | `src/lib/supabase/admin.ts` only     |

Rules:

- `NEXT_PUBLIC_*` values are bundled into browser JavaScript. Never put a secret in one.
- The secret key bypasses Row Level Security. It must only exist in server environments (`.env.local`, Vercel), never in client code or git.
- `.env*` files are git-ignored except `.env.example`.

## Environments

| Environment | Database                            | App                    |
| ----------- | ----------------------------------- | ---------------------- |
| Local app   | Cloud project `supportiq-dev`       | `pnpm dev`             |
| Local tests | Postgres only, in Docker (`:54322`) | `pnpm db:test`         |
| CI          | Local Supabase on GitHub runner     | Production build + e2e |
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

After that, `pnpm db:push` (`supabase db push --remote`) applies new migrations to the linked cloud project. Without `--remote` this CLI version targets the local Docker database. Supabase calls a project's main database "production" in its prompt; for `supportiq-dev` that's expected. The project ref is in your Supabase dashboard URL: `supabase.com/dashboard/project/<project-ref>`.

## Cloud auth settings (one time, Module 1.3)

In the Supabase dashboard for `supportiq-dev`:

1. **Authentication → URL Configuration:** Site URL `http://localhost:3000`. Add `http://localhost:3000/**` to Redirect URLs. Email links are built from the **Site URL**, so at deploy time (end of Phase 1) the Site URL must change to the live URL, or every email will link to localhost.
2. **Authentication → Sign In / Providers → Email:** keep "Confirm email" on. Set the minimum password length to 8.
3. **Authentication → Email Templates:** paste [supabase/templates/confirmation.html](../supabase/templates/confirmation.html) into "Confirm signup" and [supabase/templates/recovery.html](../supabase/templates/recovery.html) into "Reset password". Optional: the default templates also work, but their links only open in the browser you signed up in.
4. Apply the database migrations: `pnpm db:push` (after the one-time link above).

Emails come from Supabase's built-in sender, which only delivers to your project team's addresses and a few per hour. Resend with a real domain comes at the end of Phase 1 (D-019).

## E2E tests and auth

- Locally, `pnpm test:e2e` runs everything except the email flows (`e2e/auth-flow.spec.ts`), which are skipped.
- CI starts a local Supabase (database, auth, Mailpit inbox) and runs them with `E2E_SUPABASE=1`. Its auth settings and email templates come from `supabase/config.jsonc`.

## Ports

Other local projects already use `:3000`, `:3100`, `:3220` and `:3301` on the main dev machine. `next dev` picks the next free port if `:3000` is taken. E2E tests always use `:3456` (override with `E2E_PORT`).
