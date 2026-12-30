# Architecture Decisions

A short record of each decision and why it was made. Add new decisions at the bottom; don't rewrite old ones. If a decision changes, add a new entry that replaces the old one.

Status: **Accepted** = settled. **Provisional** = direction chosen, but it gets confirmed by a small spike in the phase that needs it.

---

### D-001: Conversations and tickets — Accepted

- `conversations` is the message thread with a customer, from any channel (widget, later email).
- `tickets` is an optional work item linked **1:1** to a conversation. It's created on human handoff or manually by an agent.
- One `messages` table with `type`: `customer | agent | ai | internal_note | system`.
- `ticket_events` stores history (status changes, assignment, priority, tags) for the timeline and audit.
- **Removed from the handover list:** `ticket_comments` (now internal-note messages), `ai_conversations` (AI chats are conversations), `ticket_assignments` (current assignee lives on the ticket; history lives in `ticket_events`).
- **Why:** one timeline, no duplicate storage, and AI-to-human handoff is just "attach a ticket to the existing conversation".

### D-002: Phase 2 has a basic widget with no AI — Accepted

A minimal embeddable widget (send and receive messages) is built in Phase 2 as the real inbound channel. Phase 3 adds AI to the same widget.
**Why:** without it, Phase 2 tickets can only come from seed data, and "reply to customer" goes nowhere.

### D-003: Widget visitor identity — Provisional (decided in Phase 2)

- Visitors start **anonymous**, with optional email capture. **Verified identity** (the business's server signs the user ID with HMAC) comes in Phase 3.
- Preferred mechanism: Supabase **Anonymous Sign-ins**. They give the visitor a real JWT, so RLS and Realtime authorization work natively. Captcha (Turnstile) protects sign-in.
- Fallback: the widget only talks to `/api/widget/*` route handlers, plus Realtime Broadcast on channels the server authorizes.
- **Phase 1 impact:** the profile trigger and onboarding must ignore anonymous users (`is_anonymous = true`), and workspace RLS must never grant them access.

### D-004: Background jobs — Accepted (built in Phase 2)

Postgres-native: `pg_cron` for schedules, Supabase Queues (`pgmq`) for work items, and Edge Functions (or a Next.js route called via `pg_net`) to process them.
**Why:** no extra vendor. Used for SLA warnings and breaches, document ingestion, automations and email.
**Alternative:** Inngest, if the Postgres-native approach proves painful.

### D-005: Email provider — Accepted

**Resend**: SMTP for Supabase Auth emails (confirmations, password reset) and its API for app emails (invitations, notifications). Locally, Supabase's built-in mail catcher (Mailpit) is used.
**Why:** Supabase's default SMTP is rate-limited and meant for development only.

### D-006: Roles — Accepted

`owner | admin | agent`. The handover's "Manager" means **Admin**. Team leads may come later as a team-level flag, not a workspace role.

### D-007: Routing — Accepted

- App: `/w/[workspaceSlug]/...`, so the active workspace is always explicit in the URL. It's not stored in the JWT, because users can belong to several workspaces.
- Help center: `/help/[workspaceSlug]` (path-based). Subdomains and custom domains are Stretch.
- Widget iframe: `/widget/[workspaceId]`.

### D-008: UI component base — Accepted

**shadcn/ui** (Radix primitives; the generated code lives in our repo, so we own and restyle it). Toasts: `sonner`. Icons: `lucide-react`.
**Why:** accessible modals, menus and tooltips out of the box, while the visual design stays ours.

### D-009: Email as a support channel — Accepted

Out of scope for Core. Listed as Stretch (Phase 4 integrations). The conversation model (D-001) already allows extra channels.

### D-010: Core vs Stretch — Accepted

**Core** (needed for the central demo):

- auth and workspaces
- inbox and tickets
- customers and team
- SLA
- realtime and collision detection
- knowledge base and RAG
- widget, handoff and copilot (summarize, suggest reply)
- help center
- AI categorization
- notifications
- basic analytics
- rule-based automation
- tests and deployment

**Stretch:**

- website crawling
- translation
- sentiment trends
- smart assignment beyond round-robin
- parent-child tickets
- inbound email
- Slack/Shopify/webhooks
- billing
- Google sign-in
- MFA
- custom domains
- dark mode

### D-011: Login methods — Accepted

Email and password with email confirmation. Google OAuth and MFA are Stretch.

### D-012: Tooling — Accepted

- pnpm as the package manager.
- The Supabase CLI is installed as a **project dev dependency** (`pnpm supabase ...`), not globally.
- Local Supabase stack via Docker Desktop (WSL2 backend). If Docker isn't possible, use a cloud dev project, but local RLS tests then need CI.
- RLS tests: pgTAP via `supabase test db`.
- CI: GitHub Actions.

### D-013: Server data access — Accepted

- Default: the **user-scoped Supabase client** (the user's JWT), so RLS applies to every query.
- The **service-role (secret key) client** is allowed only in `src/lib/supabase/admin.ts`. It's imported only by explicitly listed server modules (widget endpoints, jobs, invitation acceptance), and those modules must always filter by `workspace_id`.
- Both files are marked `server-only` so they can never be bundled for the browser.

### D-014: Multi-row writes go through Postgres functions — Accepted

Operations that must be atomic (create workspace + owner membership, accept invitation, transfer ownership) are SQL functions (RPCs) that run in a single transaction. They're not separate calls from Next.js.

### D-015: Embeddings — Provisional (Phase 3)

OpenAI `text-embedding-3-small` (1536 dimensions), hybrid search (pgvector + Postgres full-text). The embedding model name is stored per chunk, so re-embedding is possible later.

### D-016: Local development without the full Docker stack — Accepted (replaces the local-stack part of D-012)

- The dev machine has 8 GB RAM, too little for the full local Supabase stack (about 2–4 GB).
- **The app runs against the cloud project `supportiq-dev`.** `.env.local` holds its URL and keys.
- **Docker runs only Postgres** (`pnpm db:start` = `supabase db start`, about 1 GB) for pgTAP tests (`pnpm db:test`), `pnpm db:reset` and type generation.
- Migrations are written locally in `supabase/migrations`, tested against local Postgres, then applied to the cloud project with `pnpm db:push` (after a one-time `pnpm supabase link`).
- Auth emails in development go through the cloud project (Supabase's built-in email until Resend is set up in 1.3), not Mailpit.
- CI still runs pgTAP on GitHub's runners on every push.

### D-017: Docker optional; deploy at the end of Phase 1 — Accepted

- Docker (local Postgres) is a **development convenience only**: it runs database security tests instantly on the dev machine. GitHub CI runs the same tests on every push, so Docker is never required, and nothing in the live app uses it.
- The live app = Vercel (website) + the Supabase cloud project (database and login). No Docker files in the project.
- The first Vercel deploy moves from Module 1.1 to the **end of Phase 1**, when there is login, workspaces and a dashboard worth putting online.
- Supabase cloud keys are first needed in **Module 1.3** (login). Until then, `.env.local` holds placeholders.

### D-018: Visual design foundations — Accepted

- **Look:** clean, calm, professional (references: Linear, Intercom, Stripe). Light theme only for now; dark mode is Stretch (D-010).
- **Font:** Geist Sans for the interface, Geist Mono for IDs and code (loaded by `next/font`, no external requests).
- **Colors:** one brand color (indigo, `--primary`), very slightly cool grays, four status colors (success, warning, destructive, info). All defined once as CSS variables in `src/app/globals.css`; changing the brand color is a one-line edit.
- **Accessibility:** text colors meet WCAG AA contrast. An automated axe check runs on the design previews in CI, and it already caught and fixed 7 low-contrast elements.
- **Components:** shadcn/ui "radix-nova" style (D-008). Generated files live in `src/components/ui/` and are ours to edit. Shared building blocks are in `src/components/shared/`, the app layout in `src/components/layout/`.
- **Tooling notes:** shadcn's `cn` package (by the shadcn author) replaces `clsx` + `tailwind-merge`. The `shadcn` package is a dev dependency because `globals.css` imports its CSS helpers at build time.
- **Navigation icons are referenced by name** (`nav-icons.ts`), because Server Components can't pass icon components to the client sidebar.
- **Design previews:** `/dev/ui` (all components) and `/dev/ui/shell` (app layout) exist in development and CI only, and return 404 in production.

### D-019: Authentication details — Accepted

- **Email/password only** in Phase 1, with email confirmation. Forms use React Hook Form + Zod in the browser; the Server Actions validate again with the same schemas (`src/features/auth/schemas.ts`).
- **Email links** go to `/auth/confirm`. Our email templates (`supabase/templates/`) send a token hash, which works in any browser. Supabase's default `?code=` links work too (same browser only).
- **Emails:** Supabase's built-in sender while developing (only delivers to the project team's addresses, a few per hour). Resend SMTP with a verified domain moves to the end of Phase 1, together with the Vercel deploy.
- **After login:** `/app`, which opens the last workspace used, else the first one, else `/onboarding` (Module 1.4, D-020).
- **Protection in three layers:** the proxy redirects signed-out visitors (convenience); every private page and action calls `requireUser()`/`getCurrentUser()` (`getClaims()`, never `getSession()`); RLS in the database is the final word.
- **No account enumeration:** sign-up and forgot-password show the same message whether or not the email is registered, including when Supabase's per-address email limit kicks in (it only triggers for registered addresses). Redirect targets (`?next=`) must be same-site paths (`safeNextPath`).
- **Passwords:** changing it in account settings needs the current password. Any password change or reset signs out the user's other devices.
- **Email link types:** `/auth/confirm` accepts only the types the app sends (`signup`, `email`, `recovery`); invite and email-change links are added with those features.
- **Email-flow e2e tests run in CI only.** CI starts a throwaway local Supabase with a Mailpit inbox; locally those tests are skipped (8 GB RAM, D-016). Fake users never touch the cloud project.

### D-020: Workspaces and invitations — Accepted

- **URLs:** every workspace page lives under `/w/<slug>`. Someone who isn't a member gets the same 404 as for a workspace that doesn't exist. `/app` picks where to go after login; a `siq_ws` cookie remembers the last workspace (only a hint: membership is checked every time).
- **Invites are links for now.** An owner or admin creates an invite for an email and role and copies the link to send it themselves. Emailing invites comes with Resend at the end of Phase 1. The link holds a random 256-bit token; the database stores only its SHA-256 hash, so a leaked database can't be used to join. Links work once, for that email only, and expire after 7 days. Creating a new link for the same email cancels the old one.
- **No service-role key for invites** (the plan expected one): `get_invitation` and `accept_invitation` are `SECURITY DEFINER` functions that look up the hash themselves, so the app keeps using the user's own client (D-013).
- **`/invite/<token>` works signed out:** it shows the workspace and offers log in or sign up. After sign-up, the confirmation link returns to the invite (a short-lived cookie scoped to `/auth/confirm` carries the way back, since our email links don't).
- **Ownership:** a workspace always has at least one owner (database trigger). Owners can't be demoted or removed directly; ownership moves with "Make owner", which turns the old owner into an admin.

- **Hardening after the Phase 1 security review** (migration `20261229120000_workspace_hardening.sql`):
  - Accepting an invite needs the account's email to be **confirmed** (`auth.users.email_confirmed_at`), not just a matching email claim. **"Confirm email" must stay on in the Supabase project:** with it off, Supabase marks every new account as confirmed, so anyone holding an invite link could sign up as the invited address. Turn it off only briefly for local testing.
  - Time zones must be IANA region names (`Europe/London`, `UTC`). Postgres also accepts POSIX strings and abbreviations that browsers reject. Pages format dates with a UTC fallback as a second guard. The allowed names live in `private.time_zone_names`, copied once from Postgres (`20261230120000_fast_timezone_check.sql`), because reading Postgres's full list on every save was slow enough to time out.
  - One user can create at most 10 workspaces (stops address squatting).
  - **Deleting the only owner of a workspace is blocked** by the owner guard, also from the Supabase dashboard. That's deliberate: a future "delete my account" feature must first transfer ownership or delete those workspaces.

### D-021: Onboarding — Accepted

- **Three steps, after sign-up:** create workspace → invite your team (skippable) → support basics (business hours, brand colour, website). Finishing sets `onboarding_completed_at` and opens the workspace.
- **Name isn't a separate step:** sign-up already asks for it, and it can be changed in Account.
- **Resumable from data, not browser state:** until `onboarding_completed_at` is set, `/app` sends the owner back to the team step, and the dashboard shows "Continue setup". Finished steps can't be reopened; everything stays editable in Settings.
- **Only the creator onboards.** People who join by invite go straight to the workspace.
- **Business hours** are stored as open days only (`{"mon": {"open": "09:00", "close": "17:00"}}`) in the workspace's time zone, validated with Zod on the server. One opening period per day for now.
- **Dashboard checklist** ticks come from real data (members or pending invites, saved hours). The chat widget and knowledge base are listed as "Coming soon".

### D-022: Deploy and email domain wait until the product is mostly built — Accepted (replaces the timing in D-017)

- **No Vercel deploy at the end of Phase 1.** The first deploy happens once the inbox, tickets, customers, knowledge base and analytics work, so the live site shows a real product. Until then the app runs locally against the Supabase cloud project.
- **No email domain for now.** The user has none. Resend (D-005) and its verified domain are revisited at deploy time. Until then:
  - Supabase's built-in sender delivers confirmation and reset emails only to members of the Supabase team, which is enough for local testing.
  - Invites stay as copyable links (D-020). Notifications are in-app only.
- **Why:** deploying an app with only sign-up and team invites shows little, and every live service adds setup and upkeep. Both items are on the end-of-project list in `PROJECT_STATUS.md`.
