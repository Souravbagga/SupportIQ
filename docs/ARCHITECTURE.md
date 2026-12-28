# SupportIQ — Architecture

How the system fits together. Decisions referenced as D-xxx are in [DECISIONS.md](DECISIONS.md). The full requirements are in [HANDOVER.md](HANDOVER.md).

---

## 1. Product in one paragraph

SupportIQ is a multi-tenant customer support SaaS. A business signs up, creates a **workspace**, invites agents, adds its knowledge, and installs a **chat widget** on its website. Customers chat with an **AI assistant** that answers only from that business's knowledge and shows its sources. When the AI can't help, the conversation becomes a **ticket** in the shared inbox. An agent picks it up with full history, an AI summary and copilot help. Admins configure SLAs and automations and review analytics.

---

## 2. High-level architecture

```
  Business users (owner/admin/agent)      Customers on a business's website
           │                                   │                    │
           ▼                                   ▼                    ▼
  ┌─────────────────┐              ┌────────────────────┐  ┌────────────────┐
  │  App  /w/[slug] │              │ Widget loader (JS) │  │ Help center    │
  │  (Next.js RSC + │              │  → iframe          │  │ /help/[slug]   │
  │  client comps)  │              │  /widget/[wsId]    │  │ (public, SSR)  │
  └────────┬────────┘              └─────────┬──────────┘  └───────┬────────┘
           │                                 │                     │
           ▼                                 ▼                     ▼
  ┌──────────────────────────────────────────────────────────────────────────┐
  │ Next.js on Vercel                                                        │
  │  • Server Components (reads)  • Server Actions (app writes)              │
  │  • Route Handlers /api/* (widget, AI streaming, webhooks)                │
  │  • proxy (middleware): session refresh + route protection                │
  └──────┬───────────────────────────────┬──────────────────────┬────────────┘
         │ user JWT (RLS applies)        │ service role         │
         │                               │ (narrow, D-013)      │
         ▼                               ▼                      ▼
  ┌──────────────────────────────────────────────────┐   ┌──────────────┐
  │ Supabase                                         │   │ OpenAI       │
  │  Postgres + RLS + pgvector + full-text search    │   │ (chat +      │
  │  Auth · Storage · Realtime (changes, broadcast,  │   │  embeddings) │
  │  presence) · pg_cron + pgmq · Edge Functions     │   └──────────────┘
  └──────────────────────────────────────────────────┘   ┌──────────────┐
                                                         │ Resend email │
                                                         └──────────────┘
```

**Principles**

1. **One Next.js app** serves the dashboard, help center, widget iframe and API. No microservices.
2. **The database is the security boundary.** Every tenant table has `workspace_id` and RLS policies. UI hiding and server checks are extra layers, not the main protection.
3. **Server-side writes.** Writes from the app use Server Actions with Zod validation. Atomic multi-step writes are Postgres functions (D-014).
4. **Reads use the user's JWT** wherever possible, so RLS is always applied. The service-role client is the exception, and its use is listed explicitly (D-013).
5. **Slow work runs in the background** (ingestion, SLA timers, automations, email) through `pg_cron` and `pgmq` (D-004), never inside a user request.

---

## 3. Folder structure

```
SupportIQ/
├─ CLAUDE.md                  # standing context for Claude sessions
├─ README.md
├─ PROJECT_STATUS.md          # updated after every module
├─ docs/
│  ├─ ARCHITECTURE.md  DECISIONS.md  DATABASE_SCHEMA.md  ENVIRONMENT.md
│  ├─ PHASE_1_PLAN.md  (one plan per phase)
│  └─ HANDOVER.md  HANDOVER_REVIEW.md
├─ supabase/
│  ├─ config.toml
│  ├─ migrations/             # timestamped SQL, the only way the schema changes
│  ├─ tests/                  # pgTAP: RLS + function tests
│  └─ seed.sql                # local/demo data
├─ e2e/                       # Playwright specs
├─ .github/workflows/ci.yml
└─ src/
   ├─ proxy.ts                # session refresh + auth redirects
   ├─ app/
   │  ├─ (auth)/              # login, signup, forgot-password, reset-password
   │  ├─ auth/                # callback/confirm route handlers
   │  ├─ account/             # the user's own name, password, workspaces
   │  ├─ app/                 # signed-in home: picks the workspace or onboarding step
   │  ├─ onboarding/          # create workspace, then [slug]/team and [slug]/basics
   │  ├─ invite/[token]/      # invite links (work signed out)
   │  ├─ w/[slug]/            # authenticated workspace app (app shell layout)
   │  │  ├─ page.tsx          # dashboard + getting-started checklist
   │  │  ├─ settings/         # general + business hours; members/ (team)
   │  │  └─ (Phase 2+) inbox/ tickets/ customers/ team/ knowledge/ analytics/
   │  ├─ help/[slug]/         # Phase 3, public help center
   │  ├─ widget/[workspaceId]/# Phase 2, widget iframe page
   │  └─ api/                 # route handlers (widget, AI, jobs)
   ├─ components/
   │  ├─ ui/                  # shadcn primitives (restyled)
   │  ├─ layout/              # AppShell, Sidebar, Topbar, PageHeader
   │  └─ shared/              # EmptyState, FormField, ErrorState, …
   ├─ features/               # one folder per domain
   │  └─ <feature>/
   │     ├─ components/       # feature UI
   │     ├─ actions.ts        # Server Actions (business logic, writes)
   │     ├─ queries.ts        # data access (reads)
   │     └─ schemas.ts        # Zod schemas shared by client + server
   ├─ lib/
   │  ├─ supabase/            # client.ts, server.ts, admin.ts, proxy.ts
   │  ├─ email/               # Resend adapter + templates
   │  ├─ env.ts               # validated environment variables
   │  └─ utils.ts
   └─ types/database.ts       # generated by `supabase gen types`
```

**Where the layers live:** UI goes in `components/` and `features/*/components`. Business logic goes in `features/*/actions.ts` and SQL functions. Data access goes in `features/*/queries.ts` and RLS. The Phase 2 widget loader script gets its own tiny build output; it's decided in Phase 2.

---

## 4. Tenant isolation strategy

1. **Every tenant-owned row has `workspace_id uuid not null`** with a foreign key to `workspaces` and an index.
2. **RLS is enabled on every table.** There are no permissive "anon" policies on tenant data.
3. **Helper functions** live in a non-exposed `private` schema: `private.is_workspace_member(ws_id)` and `private.has_workspace_role(ws_id, roles[])`. They are `SECURITY DEFINER`, `STABLE`, with a fixed `search_path`. This avoids the infinite recursion you get when `workspace_members` policies query `workspace_members` directly.
4. **Policies wrap `auth.uid()` as `(select auth.uid())`** so Postgres evaluates it once per query instead of per row.
5. **Composite foreign keys stop cross-tenant references.** Child tables reference `(workspace_id, id)` (for example `tickets(workspace_id, assignee_id) → workspace_members(workspace_id, user_id)`), so a row can never point into another workspace, even through a bug in server code.
6. **`SECURITY DEFINER` RPCs** (workspace creation, vector search, widget operations) take or derive `workspace_id` and filter on it explicitly. RLS doesn't protect inside them.
7. **Storage paths** start with `workspace_id/`, and storage policies check membership on that prefix.
8. **Realtime** channel authorization reuses the same membership helpers.
9. **Tests prove it.** pgTAP tests run as two different users in two workspaces and confirm that neither can read or write the other's rows. They run in CI on every push.

---

## 5. Data model overview (all phases)

Detailed columns are added to [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) as each phase is built.

| Area               | Tables                                                                                                                      | Phase |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----- |
| Identity & tenancy | `profiles`, `workspaces`, `workspace_members`, `workspace_invitations`                                                      | 1     |
| Support core       | `customers`, `conversations`, `messages`, `tickets`, `ticket_events`, `tags`, `ticket_tags`, `customer_tags`, `attachments` | 2     |
| Team & ops         | `teams`, `team_members`, `sla_policies`, `notifications`, `csat_responses`                                                  | 2     |
| Knowledge & AI     | `kb_categories`, `kb_articles`, `kb_documents`, `kb_chunks` (vector + tsvector), `ai_usage_logs`                            | 3     |
| Automation         | `automation_rules`, `automation_runs`                                                                                       | 4     |

Notes:

- SLA due times are stored as columns on `tickets` (`first_response_due_at`, `resolution_due_at`, breach flags), so the inbox can sort and filter cheaply. Business hours live on `workspaces` (Phase 1, JSON validated by Zod).
- Ticket numbers are per workspace (#1, #2, …), generated from a counter row on `workspaces` inside a transaction.
- The handover's `activity_logs` is covered by `ticket_events` for tickets. A general workspace audit log is Stretch.

---

## 6. Roadmap and dependencies (revised)

```
Phase 1  Foundation ──► Phase 2  Support core ──► Phase 3  AI ──► Phase 4  Automation & polish
 auth, workspaces,       conversations/tickets,    KB + RAG,        rule engine, smart
 RLS, design system,     inbox, customers, teams,  AI in widget,    assignment, analytics,
 onboarding, CI          SLA + jobs, realtime,     handoff, copilot, notifications+, settings,
                         basic widget (no AI),     categorization,  hardening, demo, docs
                         CSAT, basic dashboard     help center
```

- **Phase 2 depends on Phase 1:** workspaces, RLS helpers, membership roles, app shell, design system, CI.
- **Phase 3 depends on Phase 2:** conversations/messages (AI writes into them), widget (AI added to it), tickets (handoff), jobs (ingestion), Storage (PDFs).
- **Phase 4 depends on Phases 2 and 3:** ticket events (automation triggers), categories and sentiment (rule conditions), SLA and CSAT data (analytics).
- **The central demo works at the end of Phase 3.**
