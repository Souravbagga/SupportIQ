# Project Status

_Last updated: 2026-12-31_

## Current state

- **Phase:** 2, Core customer support (plan: [docs/PHASE_2_PLAN.md](docs/PHASE_2_PLAN.md), approved 2026-12-30)
- **Phase 1:** done 2026-12-30 (CI green, manual two-account check passed). Deploy and email domain moved to the end (D-022)
- **Plan (agreed 2026-12-27):** build the app first, then one design pass over every screen (after researching similar products for a distinct look). Each module is tested against the real Supabase project before the next one starts.
- **Module 2.2 Inbox and tickets:** done 2026-12-31 (CI green). Inbox with views, search, filters; new ticket form; ticket page with timeline, reply, internal notes, status, priority, assignee, category, tags, reopen, conflict protection; attachments on replies and notes; ticket categories in Settings. Files upload from the browser straight to the private `attachments` bucket (Server Actions take at most 1 MB); `recordAttachments` checks each path belongs to the user's own message and reads the real size and type from storage. Downloads go through `/w/<slug>/attachments/<id>`, which checks access and redirects to a 60-second signed link. CI starts the storage service.
- **Module:** 2.3 Customers. Built and tested locally: directory with search, tag filter and pages; Add customer; profile with tickets, activity, editable details and notes, tags, New ticket for this customer, and delete (owners and admins) for privacy requests. Ticket pages link to the profile. No database changes.
- **Next step:** the user's manual check of 2.3, then commit; next module 2.4 (chat widget).
- **Known limit:** files in storage aren't removed when their record can't be saved or their customer is deleted (no cleanup yet).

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

- **Module 1.2 Design system** (completed 2026-12-27):
  - Design tokens in `src/app/globals.css`: indigo brand, cool grays, status colors, Geist fonts, radius and shadow scale (D-018)
  - 19 shadcn/ui components in `src/components/ui/` (Radix based), badge gains success/warning/info styles
  - Shared: `PageHeader`, `EmptyState`, `ErrorState`, `ListSkeleton`, `FormField` (React Hook Form + Zod), `ConfirmDialog`
  - Layout: `AppShell` (collapsible sidebar, mobile drawer, skip link), `SidebarNav` (unbuilt features shown as "Soon"), `UserMenu`, `WorkspaceBadge`
  - Previews: `/dev/ui`, `/dev/ui/shell` (404 in production)
  - Public pages: landing page with a top bar (Log in / Sign up)
  - Tests: 24 unit/component tests; 16 Playwright tests incl. axe accessibility checks on desktop + mobile

- **Module 1.3 Authentication** (completed 2026-12-28, tested by the user against the cloud project):
  - Database: `profiles` table, sign-up trigger, RLS (own row only), column privileges; 16 pgTAP tests ([docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)); generated types in `src/types/database.ts`
  - Pages: `/signup` (then "check your email"), `/login`, `/forgot-password`, `/reset-password`, `/account` (name + password); `/auth/confirm` handles email links; log out from the top bar
  - Code: `src/features/auth/` (schemas, actions, queries, paths, errors, form components); `src/proxy.ts` redirects signed-out visitors; pages and actions check again with `requireUser()`
  - Email templates in `supabase/templates/`; built-in Supabase email for now (D-019)
  - Tests: 53 unit/component tests; 21 pgTAP tests for `profiles`; 26 Playwright tests locally (+ 3 email-flow tests that run in CI only, against a throwaway Supabase with Mailpit)
- **Review of modules 1.1–1.3** (2026-12-27), own review plus an independent security review:
  - Fixed: forgot-password and sign-up could reveal whether an email has an account (per-address rate limit); form crash when the server can't be reached; trigger functions moved to the non-exposed `private` schema; `avatar_url` locked down (https only, not user-writable yet)
  - Added: current password required to change it; other devices signed out after a password change or reset; confirm links limited to the types the app sends; error page and 404 page; security headers (no framing, nosniff, referrer and permissions policies); page title template; neutral header placeholder (no "Log in" flash for signed-in users); submit buttons stay disabled until the page is ready and forms use POST, so a very early submit can't wipe input or put it in the URL
  - Connected 2026-12-28: `.env.local` keys, dashboard auth settings, `pnpm db:push` (now `--remote`); migration also creates profiles for users who signed up before it ran; `getCurrentUser` calls `io()` before the token check (Cache Components)
  - CI: the real email flows (sign up → confirm → log in, forgot → reset) pass against the throwaway Supabase
  - Docs: `.env.example` and ENVIRONMENT.md now describe the cloud setup (D-016); Site URL must change at deploy

- **Module 1.4 Multi-tenant workspaces** (completed 2026-12-28):
  - Database: `workspaces`, `workspace_members`, `workspace_invitations`, role enum, owner guard, RLS on all three, teammates' profiles readable; functions for create, slug check, members list, invitations and ownership transfer; 66 pgTAP tests ([docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md))
  - Pages: `/app` (opens the last or first workspace, else onboarding), `/onboarding` (basic create-workspace form; the full flow is 1.5), `/w/[slug]` (sidebar with workspace switcher, honest dashboard), `/w/[slug]/settings` (name, address, time zone, brand colour, website; read-only for agents), `/w/[slug]/settings/members` (invite link, roles, remove, leave, make owner, pending invites with revoke / new link), `/invite/[token]` (signed out, wrong account, expired, used, accept)
  - `/account` lists your workspaces; the top bar has "Open app"; sign-up from an invite link returns to the invite after confirming the email
  - Code: `src/features/workspaces/` (roles, slug, schemas, time zones, queries, actions, components), `src/lib/db-errors.ts`, `src/lib/run-action.ts`, `src/components/ui/native-select.tsx`
  - Decisions: D-020 (invite links instead of emails until Resend, hashed tokens, no service role)
  - Tests: 93 unit/component tests; 66 + 23 pgTAP tests; Playwright: signed-out checks pass locally, and a CI-only journey (create workspace → invite → sign up from the link → join as agent → limits → promote) plus an outsider-gets-404 test

- **Module 1.5 Onboarding** (completed 2026-12-28):
  - Steps with a progress bar: `/onboarding` (create workspace) → `/onboarding/[slug]/team` (invite, skippable) → `/onboarding/[slug]/basics` (business hours, brand colour, website) → workspace
  - Resumes from data: `/app` returns an owner with unfinished setup to the team step; the dashboard shows "Continue setup"
  - Dashboard: getting-started checklist from real data; widget and knowledge base marked "Coming soon"
  - Settings: business hours card (read-only for agents)
  - Code: `src/features/workspaces/business-hours.ts`, `onboarding.ts`, onboarding and checklist components; decisions D-021
  - Tests: 107 unit/component tests; CI journey now goes through onboarding (invite, resume, Saturday hours, finish, checklist 3 of 3)

- **Phase 1 close** (started 2026-12-29):
  - CI fixes: Supabase test ports kept out of Linux's temporary port range; `/app` turned into a page so redirects after login and password reset work; accessibility scans stop animations first
  - Independent security review of 1.4 + 1.5: no high-severity issues. Fixed in `20261229120000_workspace_hardening.sql`: invites need a confirmed email; time zones must be IANA names (plus a UTC fallback when formatting dates); at most 10 workspaces per user. Recorded: the only owner of a workspace can't be deleted until ownership moves (D-020)
  - Found by running the CI journey locally: the first time zone check read Postgres's whole time zone list on every save and could time out (fixed in `20261230120000_fast_timezone_check.sql`); button hover colours were below 4.5:1 contrast (fixed, with hover tests in `e2e/design-system.spec.ts`); the invite page read the clock before `io()` (fixed)
  - Accessibility scans added to every signed-in page in the CI journey (onboarding, dashboard, settings, team, invite)
  - Tests: 109 unit/component tests; 104 pgTAP tests; 36 Playwright tests in CI
  - Manual two-account check by the user against the cloud project passed (2026-12-30)

## Phase 1 progress

| Module                     | Status                                  |
| -------------------------- | --------------------------------------- |
| 1.1 Project setup          | Done                                    |
| 1.2 Design system          | Done                                    |
| 1.3 Authentication         | Done                                    |
| 1.4 Multi-tenant workspace | Done                                    |
| 1.5 Onboarding             | Done                                    |
| Deploy to Vercel           | Moved to the end of the project (D-022) |

## Prerequisites

| #   | Item                        | Status                                          | Needed by   |
| --- | --------------------------- | ----------------------------------------------- | ----------- |
| P1  | pnpm                        | Done (12.30.1, installed via npm, user-level)   | —           |
| P2  | Docker Desktop (WSL2)       | Done, optional (local DB tests only, D-016/017) | —           |
| P3  | Supabase cloud project keys | Done: project `supportiq`, linked, migrated     | 1.3         |
| P4  | Vercel linked to the repo   | Deferred (D-022)                                | Deploy time |
| P5  | Resend account + domain     | Deferred; user has no domain yet (D-022)        | Deploy time |

## End-of-project tasks

- Combine all project docs into one plain-language "building journey" document that anyone can read to understand what was built and how.
- Deploy to Vercel once the inbox, tickets, customers, knowledge base and analytics work: env vars in Vercel, `NEXT_PUBLIC_APP_URL` set to the live address, Supabase Site URL and redirect URLs updated (D-022).
- Decide on email: without a domain, Supabase's built-in sender only reaches the Supabase team, so strangers can't confirm sign-ups. Options then: buy a domain for Resend, or keep the demo to invited testers (D-022).
- Make sure "Confirm email" is on in Supabase before going live (D-020).
- Before going live, remove the working docs (`docs/`, `PROJECT_STATUS.md`, `CLAUDE.md`, `AGENTS.md`) from the public GitHub repo; they are notes for continuing the build, not for visitors. Keep a private copy so work can continue. Rewrite `README.md` as the public project page. Note: deleting files doesn't erase them from git history, so the repo history also needs cleaning (or a fresh public repo) at that point.

## Known issues

- Dev machine has 8 GB RAM, with about 1.5 GB free during work. Node tools occasionally crashed with native out-of-memory errors; reruns succeeded.
- Other local apps occupy ports 3000, 3100, 3220 and 3301. E2E tests use 3456. The user runs the dev server on 3000; while it runs, run e2e with `E2E_PORT=3000` (Next won't start a second dev server in the same folder).
- Supabase rate-limits auth requests per IP. Because login runs in Server Actions, all users share the server's IP from Supabase's point of view. Fine at portfolio scale; revisit before real traffic (Phase 4 hardening).
- `pnpm peers check` warns that `eslint-config-next`'s plugins declare ESLint ≤9 while ESLint 10 is installed. Lint runs fine; revisit when the plugins update.
