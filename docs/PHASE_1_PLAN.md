# Phase 1 — Foundation, Authentication and SaaS Workspace

**Status:** Planned, awaiting approval to start Module 1.1.
**Completion criterion (from the handover):** A business can register, create its own workspace and securely access it without seeing another business's data.

See [ARCHITECTURE.md](ARCHITECTURE.md) and [DECISIONS.md](DECISIONS.md) for the reasoning behind the choices below.

---

## 1. Phase objective

Build the base that every later feature sits on:

- a running Next.js app with CI
- a design system and app shell
- Supabase authentication
- multi-tenant workspaces enforced by RLS, with roles and invitations
- an onboarding flow that ends on a real (empty) dashboard

No support features yet, and no fake numbers.

---

## 2. Prerequisites (your actions before or during 1.1)

| #   | Action                                                                                                                | Needed by      |
| --- | --------------------------------------------------------------------------------------------------------------------- | -------------- |
| P1  | Enable pnpm: `corepack enable pnpm` (Node 24 is already installed)                                                    | 1.1            |
| P2  | Install **Docker Desktop** with the WSL2 backend, for the local Supabase stack                                        | 1.1            |
| P3  | Create a **Supabase** cloud project, `supportiq-dev` (free tier), and keep its URL and keys for `.env.local` / Vercel | 1.3            |
| P4  | Connect the GitHub repo to **Vercel** (Hobby plan)                                                                    | End of Phase 1 |
| P5  | Create a **Resend** account. A verified sending domain is needed only for real emails to other people (D-019)         | End of Phase 1 |

There's no OpenAI key in Phase 1. A production Supabase project comes later (Phase 4).

---

## 3. Feature breakdown

| Module                         | Features                                                                                                                                                                                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1.1 Project setup**          | Next.js (App Router, TS strict, `src/`), Tailwind v4, ESLint + Prettier, env validation, Supabase CLI + local stack, Supabase clients, type generation, Vitest, Playwright, pgTAP, GitHub Actions CI, README + ENVIRONMENT.md                   |
| **1.2 Design system**          | Design tokens (color, type, spacing, radius, shadow), shadcn/ui primitives restyled, app shell (sidebar, topbar, page header), shared states (empty, error, skeleton), form field pattern (RHF + Zod), toasts, internal `/dev/ui` showcase page |
| **1.3 Authentication**         | Sign up with email confirmation, login, logout, forgot and reset password, auth callback, protected routes via proxy + server checks, profile row creation, account settings (name, password)                                                   |
| **1.4 Multi-tenant workspace** | Tenancy schema + RLS, create-workspace RPC, workspace routes `/w/[slug]`, workspace switcher, workspace settings (general), members list, role changes, remove member, invitations (create, email, accept, revoke, expire), ownership rules     |
| **1.5 Onboarding**             | Multi-step flow: profile → business details → create workspace → invite team (optional) → support basics (timezone, business hours, brand color) → dashboard with an honest getting-started checklist. Resumable.                               |

---

## 4. Architecture involved

- **Routing:** `(auth)` pages are public. `/onboarding` and `/invite/[token]` need a session. `/w/[slug]/*` needs a session **and** membership.
- **Session handling:** `@supabase/ssr` with cookie sessions. `src/proxy.ts` refreshes the session on each request and redirects signed-out users. It's Next 16's replacement for `middleware.ts`; I'll confirm the name and API against the current docs at setup. The proxy is only a convenience: **every protected layout and action also checks the user on the server**, with `getClaims()`/`getUser()`, never trusting `getSession()` on the server.
- **Workspace layout** (`app/w/[slug]/layout.tsx`): loads the workspace and the user's membership server-side. If the user isn't a member, it returns `notFound()`, so other workspaces' slugs aren't revealed. The role is passed down for UI decisions; the database still enforces it.
- **Writes:** Server Actions → Zod validation → user-scoped Supabase client → RLS / RPC. Atomic operations are RPCs (D-014).
- **Service role:** in Phase 1 it's used only to send invitation emails and look up invitations by token hash. It's wrapped in `lib/supabase/admin.ts` (marked `server-only`).
- **Email:** `lib/email` has one `sendEmail()` function. In local dev the email goes to Mailpit; deployed, it goes through Resend. Supabase Auth emails go through Resend SMTP (configured in the Supabase dashboard) once the domain is ready.

---

## 5. Database changes (Phase 1 migrations)

### Types

- `workspace_role` enum: `owner`, `admin`, `agent`

### Tables

**`profiles`**: one row per real (non-anonymous) auth user.

| column                  | type        | notes                                  |
| ----------------------- | ----------- | -------------------------------------- |
| id                      | uuid PK     | FK → `auth.users.id` on delete cascade |
| full_name               | text        |                                        |
| avatar_url              | text        | nullable                               |
| created_at / updated_at | timestamptz | `updated_at` via trigger               |

**`workspaces`**

| column                  | type                   | notes                                                           |
| ----------------------- | ---------------------- | --------------------------------------------------------------- |
| id                      | uuid PK                | `gen_random_uuid()`                                             |
| name                    | text not null          | 2–80 chars (check)                                              |
| slug                    | citext unique not null | `^[a-z0-9](-?[a-z0-9])*$`, 3–40 chars, reserved words blocked   |
| timezone                | text not null          | IANA name, default `'UTC'`                                      |
| business_hours          | jsonb not null         | weekly schedule, shape validated by Zod; read by SLA in Phase 2 |
| brand_color             | text                   | hex, used by the widget and help center later                   |
| website_url             | text                   | nullable                                                        |
| onboarding_completed_at | timestamptz            | null = onboarding in progress                                   |
| created_by              | uuid                   | FK → profiles, on delete set null                               |
| created_at / updated_at | timestamptz            |                                                                 |

**`workspace_members`**

| column       | type                    | notes                                                                                                                     |
| ------------ | ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| workspace_id | uuid                    | FK → workspaces on delete cascade                                                                                         |
| user_id      | uuid                    | FK → profiles on delete cascade                                                                                           |
| role         | workspace_role not null |                                                                                                                           |
| created_at   | timestamptz             |                                                                                                                           |
|              |                         | **PK (workspace_id, user_id)**, index on `user_id`. Later tables use this composite key as their FK target for assignees. |

**`workspace_invitations`**

| column                   | type                    | notes                                                                  |
| ------------------------ | ----------------------- | ---------------------------------------------------------------------- |
| id                       | uuid PK                 |                                                                        |
| workspace_id             | uuid                    | FK on delete cascade                                                   |
| email                    | citext not null         |                                                                        |
| role                     | workspace_role not null | check: not `owner`                                                     |
| token_hash               | text unique not null    | SHA-256 of a random token; the raw token exists only in the email link |
| invited_by               | uuid                    | FK → profiles, on delete set null                                      |
| expires_at               | timestamptz not null    | default now() + 7 days                                                 |
| accepted_at / revoked_at | timestamptz             |                                                                        |
| created_at               | timestamptz             |                                                                        |
|                          |                         | **Partial unique** `(workspace_id, email)` where it's still pending    |

### Functions and triggers

- `handle_new_user()` trigger on `auth.users`: creates the `profiles` row and **skips anonymous users** (D-003).
- `set_updated_at()` trigger on tables that have `updated_at`.
- `private.is_workspace_member(ws uuid)` and `private.has_workspace_role(ws uuid, roles workspace_role[])`: the RLS helpers.
- `public.create_workspace(name, slug, timezone)` → `workspaces`: in one transaction, inserts the workspace and the caller as `owner`. It rejects anonymous callers.
- `public.accept_invitation(token text)`: hashes the token and checks it's pending, not expired, and that the email matches the caller's email. Then it inserts the membership and marks the invite accepted, all in one transaction.
- `public.transfer_ownership(ws, new_owner)`: owner only. The new owner must already be a member. Old owner → admin.
- A guard trigger on `workspace_members` blocks any update or delete that would leave a workspace with **zero owners**.

### RLS policy matrix

| Table                 | SELECT                              | INSERT                          | UPDATE                                                             | DELETE                                                                      |
| --------------------- | ----------------------------------- | ------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| profiles              | self, or anyone sharing a workspace | trigger only                    | self                                                               | — (cascade from auth)                                                       |
| workspaces            | members                             | via `create_workspace` RPC only | owner, admin                                                       | owner                                                                       |
| workspace_members     | members of the same workspace       | via RPCs only                   | owner/admin change roles (admin can't touch owners or grant owner) | owner/admin remove others (admin can't remove owners); any member can leave |
| workspace_invitations | owner, admin                        | owner, admin (role ≤ own role)  | owner, admin (revoke)                                              | —                                                                           |

Anonymous and visitor users match no policy here.

### Seed data (`supabase/seed.sql`, local only)

Two users in two separate workspaces, plus one agent. This supports manual isolation checks and E2E tests.

---

## 6. Dependencies

Versions get pinned at install time after checking compatibility. Latest as of 2026-12-25: next 16.5, react 19.3, tailwindcss 4.3, @supabase/ssr 0.12, zod 4.6, vitest 5.1, @playwright/test 1.66.

| Package                                                                                                                               | Why                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `next`, `react`, `react-dom`, `typescript`                                                                                            | Framework (handover)                                                                       |
| `tailwindcss`                                                                                                                         | Styling (handover)                                                                         |
| `@supabase/supabase-js`, `@supabase/ssr`                                                                                              | DB/auth client and cookie sessions for the App Router                                      |
| `supabase` (dev)                                                                                                                      | CLI as a project dependency: local stack, migrations, type gen, `test db`                  |
| `zod`, `react-hook-form`, `@hookform/resolvers`                                                                                       | Validation and forms (handover); resolvers connect the two                                 |
| shadcn/ui output: `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `sonner`                          | Accessible primitives, variants, icons, toasts (D-008)                                     |
| `server-only`                                                                                                                         | Makes the build fail if server code (e.g. the admin client) gets imported into the browser |
| `resend`                                                                                                                              | Invitation emails (D-005)                                                                  |
| `eslint`, `eslint-config-next`, `prettier`, `prettier-plugin-tailwindcss` (dev)                                                       | Linting and formatting                                                                     |
| `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` (dev) | Unit and component tests                                                                   |
| `@playwright/test`, `@axe-core/playwright` (dev)                                                                                      | E2E tests plus automated accessibility checks                                              |

**Deferred:** TanStack Query (Phase 2 inbox), Recharts (Phase 2 dashboard), the AI SDK and OpenAI (Phase 3).

---

## 7. Implementation sequence

Each step ends with a working, committed state. A module is done only when its tests pass and you've reviewed it.

### Module 1.1 — Project setup

1. Scaffold with `create-next-app` (TS, App Router, `src/`, Tailwind, ESLint, pnpm). Turn on strict TS options.
2. Prettier + Tailwind plugin, plus `format`, `lint` and `typecheck` scripts.
3. `src/lib/env.ts`: validate env vars with Zod at startup, kept separate for public and server variables. Add `.env.example`.
4. `pnpm supabase init` and `supabase start` (local stack). Create the Supabase clients in `lib/supabase/` (browser, server, proxy helper, admin) and the `proxy.ts` session refresh.
5. Type generation script, `pnpm db:types` → `src/types/database.ts`.
6. Vitest config plus one sample test. Playwright config plus a smoke test. A pgTAP folder plus a sample test.
7. GitHub Actions CI: install → lint → typecheck → unit tests → `supabase start` → `supabase test db` → build. (E2E gets added to CI in 1.3.)
8. ~~Link Vercel and deploy the placeholder page.~~ Moved to the end of Phase 1 (nothing worth deploying yet).
9. Write `README.md` and `docs/ENVIRONMENT.md`.

### Module 1.2 — Design system

1. Tokens in `globals.css` (`@theme`): neutral scale plus one accent, semantic success/warning/danger/info, type scale, spacing, radius, shadows. Font via `next/font`. Light theme only; tokens are named so dark mode can be added later.
2. `shadcn init`, then add and restyle: button, input, textarea, label, select, checkbox, switch, dialog, dropdown-menu, tooltip, popover, table, card, badge, avatar, tabs, separator, skeleton, sonner, sheet.
3. Shared components: `PageHeader`, `EmptyState`, `ErrorState`, `LoadingSkeleton` variants, `FormField` (RHF + Zod + label/error/description), `ConfirmDialog`.
4. Layout: `AppShell` with collapsible `Sidebar` (workspace switcher slot, nav, user menu), `Topbar`, and a responsive mobile drawer.
5. A `/dev/ui` page showing every component in every state (available in development only).
6. Component tests for FormField, ConfirmDialog and Sidebar. An axe check on `/dev/ui`.

### Module 1.3 — Authentication

1. Migration: `profiles` + `handle_new_user` trigger + RLS. pgTAP tests.
2. Pages: `/signup`, `/login`, `/forgot-password`, `/reset-password`, and a "check your email" state. All forms use Zod schemas shared between client and server.
3. Route handler `/auth/confirm` (token-hash verification for confirm and recovery links). Logout server action.
4. Protection: proxy redirects plus `requireUser()` server helper. After login, a redirect resolver sends users with no workspace to onboarding, otherwise to their last-used workspace (cookie) or first workspace.
5. Account settings: name and password change.
6. Customize the Supabase email templates (confirm, recovery). ~~Configure Resend SMTP on the cloud project.~~ Resend moved to the end of Phase 1 (D-019).
7. Tests: unit tests for schemas. E2E: sign up → confirm (read the link from the Mailpit API) → login → logout, the reset-password flow, and a protected route redirecting when signed out. E2E gets added to CI. The email-flow tests run in CI only (D-019).

### Module 1.4 — Multi-tenant workspace

> Built 2026-12-28 with three changes, recorded in D-020: invites are copyable links until Resend is set up, no service-role key is needed, and `/invite/[token]` works signed out. Business hours editing moved to 1.5.

1. Migration: enum, `workspaces`, `workspace_members`, `workspace_invitations`, helpers, RPCs, owner guard, RLS.
2. pgTAP isolation suite (see section 8) **before** any UI.
3. `/w/[slug]` layout with the membership check, plus the workspace switcher (lists the user's workspaces; "create workspace" links to the creation step).
4. Settings → General: name, slug (with an availability check), timezone, business hours, brand color. Owner/admin only.
5. Settings → Members: member list with roles, change role, remove, leave workspace, transfer ownership (owner only).
6. Invitations: invite form (email + role) → RPC/action creates the token → `sendEmail` → `/invite/[token]` page (shows the workspace and inviter, accept button; handles signed-out, wrong-email, expired and revoked cases) → accept RPC. A list of pending invites with revoke and resend.
7. Tests: pgTAP suite, unit tests for slug and role logic, E2E for invite → accept → the new member sees the workspace and an outsider gets a 404.

### Module 1.5 — Onboarding

> Built 2026-12-28 as three steps (D-021): the name step was dropped because sign-up already asks for it; business hours, brand colour and website are the last step.

1. `/onboarding` stepper. The current step is derived from data (has a profile name? has a workspace? `onboarding_completed_at` set?), so a refresh or coming back later resumes correctly.
2. Steps: (1) your name → (2) business name, slug (auto-generated, editable), website, timezone (auto-detected) → **create_workspace** → (3) invite teammates (skippable, reuses 1.4 invites) → (4) support basics: business hours, brand color → set `onboarding_completed_at` → redirect to `/w/[slug]`.
3. Dashboard (`/w/[slug]`): welcome header plus a getting-started checklist. Done items come from real data (workspace created, teammate invited, business hours set). Phase 2/3 items (install widget, add knowledge) are shown as **"Coming soon"**, not fake progress. No metric tiles until Phase 2 has real data.
4. Tests: E2E for the full new-business journey, signup → dashboard. Tests for resuming midway and for skipping invites.

### Phase close

- Run the full test suite, a manual cross-workspace check with the two seed accounts, and an axe pass on the main pages.
- Update `PROJECT_STATUS.md`, `DATABASE_SCHEMA.md` and `ARCHITECTURE.md`.
- Get your approval, then write the Phase 2 plan.

---

## 8. Testing requirements

| Layer          | Tool                       | Must cover                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database / RLS | pgTAP (`supabase test db`) | User A can't select, update or delete workspace B's rows in any Phase 1 table. An agent can't edit workspace settings, invite, or change roles. An admin can't demote, remove or create owners. No one can self-escalate their role. The last owner can't be removed or demoted. Invitations: wrong email, expired, revoked or reused tokens are rejected. Anonymous users get nothing. `create_workspace` makes exactly one owner. |
| Unit           | Vitest                     | Zod schemas (slug rules, business-hours shape), redirect resolver, permission helpers                                                                                                                                                                                                                                                                                                                                               |
| Component      | Vitest + Testing Library   | FormField errors, ConfirmDialog, Sidebar nav and mobile drawer                                                                                                                                                                                                                                                                                                                                                                      |
| E2E            | Playwright                 | Signup → confirm → onboarding → dashboard. Login/logout. Password reset. Invite → accept. Outsider gets 404 on another workspace's URL. Agent sees settings as read-only/hidden **and** a direct POST is rejected.                                                                                                                                                                                                                  |
| Accessibility  | @axe-core/playwright       | Auth pages, onboarding, dashboard, settings: no serious or critical violations                                                                                                                                                                                                                                                                                                                                                      |
| CI             | GitHub Actions             | All of the above on every push, except Playwright against preview deploys, which is optional                                                                                                                                                                                                                                                                                                                                        |

---

## 9. Completion checklist

- [ ] App runs locally from the README instructions on a clean machine
- [ ] CI is green: lint, typecheck, unit, component, pgTAP, E2E, build
- [ ] Deployed to Vercel against the cloud dev Supabase project (last step of the phase)
- [ ] Design tokens and components in place; `/dev/ui` shows all their states
- [ ] Sign up, confirm email, login, logout, forgot/reset password all work with real email delivery (Mailpit locally, Resend deployed)
- [ ] Signed-out users can't reach `/onboarding` or `/w/*`. Non-members get 404 on other workspaces.
- [ ] A new business completes onboarding and lands on its dashboard; refreshing mid-flow resumes correctly
- [ ] Invitations: send, accept, revoke, expire, wrong-email handling
- [ ] Roles enforced in the database: verified by pgTAP, not only by hidden UI
- [ ] The last-owner guard works; ownership transfer works
- [ ] No hardcoded or fake data; future features are clearly labeled as coming soon
- [ ] No secret keys in client bundles (`server-only` in place, checked in build output)
- [ ] `PROJECT_STATUS.md`, `DATABASE_SCHEMA.md`, `ENVIRONMENT.md`, `README.md` updated
