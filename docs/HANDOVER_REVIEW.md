# SupportIQ — Handover Review

Review of [HANDOVER.md](HANDOVER.md). The vision, security rules (RLS, server-side authorization, grounded AI) and working process are clear. Several foundational decisions are deferred to "design during development", and Phase 2 has no inbound channel. The items below should be settled before Phase 1 because some change the database schema.

**Status:** All open decisions resolved with the recommended options. See [DECISIONS.md](DECISIONS.md).

---

## 1. Problems in the document

| #   | Issue                                                                                                                                               | Why it matters                                                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Phase 2 has no inbound channel. The widget arrives in Phase 3; email is "future".                                                                   | "Reply to customers" goes nowhere in Phase 2 and tickets can only come from seed data, so the Phase 2 completion criterion can't really be met.                      |
| 2   | Conversations and tickets have no defined relationship. `conversations`, `messages`, `tickets`, `ticket_comments` and `ai_conversations` all exist. | This is the core modelling decision: it drives the inbox, handoff, SLA and analytics. As written, internal notes and messages overlap and AI chats are stored twice. |
| 3   | Statuses don't match: the inbox says "Pending", tickets say "Pending Customer", the dashboard says "Pending".                                       | Needs one defined set of states, including which ones pause the SLA clock.                                                                                           |
| 4   | A "Manager" role is used ("Notify the manager", "Manager reviews analytics") but the roles are only Owner, Admin and Agent.                         | Map Manager to Admin, or add a team-lead role.                                                                                                                       |
| 5   | Teams are needed in 3.7 and 4.1, but Phase 2 team management only covers individual agents.                                                         | The `teams` table belongs in Phase 2.                                                                                                                                |
| 6   | The Phase 2 dashboard shows CSAT, but no flow collects ratings.                                                                                     | The number can't be real, which breaks Rule 2 (no fake functionality).                                                                                               |
| 7   | SLA warnings and breaches need a scheduler, and the stack has none.                                                                                 | See 2A.                                                                                                                                                              |
| 8   | "If confidence is insufficient" hand off to a human.                                                                                                | LLMs don't give calibrated confidence. Define it: a retrieval similarity threshold plus the model saying the question is answerable; no sources means handoff.       |
| 9   | Metrics are named but not defined.                                                                                                                  | Does an AI reply count as first response? Business hours or calendar time? What happens on reopen? These rules decide which timestamp columns the schema needs.      |
| 10  | The central demo only works at the end of Phase 3.                                                                                                  | The riskiest parts (widget, RAG, handoff) come late. Consider an earlier end-to-end slice (section 5).                                                               |

---

## 2. Architecture review: missing pieces

### Critical (changes the schema or infrastructure)

**A. Background jobs and scheduling (the biggest gap).**
These features need work that runs outside a request:

- SLA warnings and breaches
- PDF parsing, chunking and embedding, which can exceed Vercel function timeouts
- website crawling
- automation rules, especially time-based ones
- email notifications
- sentiment and categorization

Options: Postgres-native (Supabase `pg_cron` + Queues/pgmq + Edge Functions), Vercel Cron (simple but limited), or Inngest / Trigger.dev (best developer experience, new dependency). Recommendation: Postgres-native.

**B. Widget visitor identity, security and realtime.**

- The workspace ID is public, so anyone can call the AI endpoint and burn OpenAI credits. Needed: an allowed-domains check, rate limits per IP and per session, per-workspace AI quotas, and Turnstile or a captcha on session start.
- Isolation: a small loader script that opens an iframe served by the app, which keeps the widget's CSS and the host page's code apart.
- Identity: start visitors anonymously with optional email capture, then add verified identity (the business's server signs the user ID with HMAC). Without verification, "view previous conversations" lets anyone read anyone's history.
- Realtime for anonymous visitors: Supabase Realtime authorization relies on a JWT. Either use Supabase Anonymous Sign-ins (a real JWT plus an `is_anonymous` claim for RLS), or route the widget only through `/api/widget/*` plus Broadcast on a server-signed channel. Decide up front; it shapes the RLS policies.

**C. Conversation and ticket model.** Recommendation:

- `conversations` is the message thread, from any channel.
- `tickets` is an optional work item linked 1:1 to a conversation, created on handoff or manually.
- `messages` has a `type`: customer, agent, ai, internal_note or system.
- This removes `ticket_comments` and `ai_conversations`. Add `ticket_events` for history and auditing.

**D. Database-level tenant isolation (RLS alone doesn't cover these).**

- Cross-tenant references: RLS doesn't stop a ticket in workspace A from pointing to an agent or customer in workspace B. Use composite foreign keys `(workspace_id, id)`.
- Recursion in `workspace_members` policies: use a `SECURITY DEFINER` helper such as `is_workspace_member(ws_id)`. Write `(select auth.uid())` in policies and index `workspace_id` everywhere.
- The vector search function must filter by `workspace_id` itself, because `SECURITY DEFINER` RPCs bypass RLS.
- Onboarding chicken-and-egg: create the workspace and the owner membership together in one transactional RPC.
- Workspace routing: a path slug, `/w/[slug]/...`, rather than the active workspace in the JWT, because users can belong to several workspaces.

**E. Email.** Supabase's built-in SMTP is rate-limited and meant for development only. Invites, password resets and notifications need a provider (Resend or Postmark) and a verified domain. Also decide whether inbound email as a support channel is in scope.

**F. File storage.** Supabase Storage isn't in the stack. Attachments and knowledge-base PDFs need Storage RLS policies, signed URLs, size and type limits, and a `workspace_id/...` path layout.

### Important (decide before the phase that needs it)

- **AI/RAG:** choose the embedding model now (its dimension is fixed in the schema) and plan re-embedding. Decide the chunking strategy. Use hybrid search (pgvector plus full-text). Defend against prompt injection. Build a small evaluation set. Log token cost per workspace. Run sentiment and categorization per ticket, not per message.
- **Privacy:** customer PII goes to OpenAI. Needed: a disclosure in the widget, a retention policy, customer data deletion and export, workspace and account deletion, ownership transfer, and protection against removing the last owner.
- **SLA time math:** workspace timezone, business hours and holidays, in one dedicated, well-tested function.
- **Concurrency:** Presence for who's viewing or typing, plus optimistic locking on ticket updates (a version check on `updated_at`).
- **Ticket numbering:** a per-workspace counter (#1042) that's safe under concurrent inserts.
- **Automation:** loop guards, rule ordering, and JSON conditions validated with Zod.
- **XSS:** sanitize all rich text and Markdown in messages and articles.
- **Help center URLs:** path-based `/help/[slug]` first. Subdomains or custom domains need wildcard DNS and routing in Next.js middleware/proxy.

### Missing from the stack

| Need                                      | Suggestion                                             |
| ----------------------------------------- | ------------------------------------------------------ |
| Accessible modals, dropdowns and tooltips | shadcn/ui (Radix)                                      |
| Knowledge-base editor                     | Tiptap, or Markdown with a preview                     |
| PDF parsing                               | `unpdf` or similar                                     |
| Rate limiting                             | Upstash Redis or a Postgres-based limiter              |
| Error tracking                            | Sentry                                                 |
| DB types                                  | `supabase gen types`                                   |
| Local DB + RLS tests                      | Supabase CLI + Docker Desktop (WSL2) + pgTAP           |
| CI                                        | GitHub Actions: lint, typecheck, unit tests, RLS tests |

### Check against current docs before Phase 1

These may have changed; confirm each:

- Next.js 16: `middleware.ts` renamed to `proxy.ts`.
- Tailwind v4: configured through CSS instead of a JS config file.
- Supabase: publishable and secret API keys alongside the older anon and service-role keys.
- `@supabase/ssr` for authentication in the App Router.

---

## 3. Scope risk

This is several months of work for one developer. Tag each module as **Core** (needed for the central demo) or **Stretch** (smart assignment, parent-child tickets, website crawling, translation, sentiment trends, integrations), so there is always a finished product to demo.

---

## 4. Before implementing

**Accounts and setup**

- [x] GitHub repo
- [ ] Supabase projects, separate for dev and prod (free-tier projects pause after inactivity)
- [ ] Vercel account
- [ ] OpenAI API key with a hard spending limit
- [ ] Email provider and domain (`supportiq.com` is a placeholder)
- [ ] Node LTS, pnpm, Docker Desktop (WSL2), Supabase CLI

**Open decisions**

1. How conversations and tickets relate (recommended: 2C).
2. Phase 2 inbound channel: a basic widget with no AI (recommended), email, or manual only.
3. Widget identity: anonymous only at first, or verified identity from day one.
4. Background jobs: Postgres-native or Inngest.
5. Does "Manager" mean Admin, or is it a new role?
6. Workspace routing (path slug) and help center URLs (path-based).
7. shadcn/ui as the component base.
8. Is email as a support channel in or out of scope?
9. The Core vs Stretch split.
10. Login methods: email and password only, or also Google sign-in and MFA?

**Documents to add:** `CLAUDE.md` (read automatically by Claude Code each session), `DECISIONS.md` (architecture decision log), and a metrics definitions section.

---

## 5. Suggested roadmap change

- **Phase 1:** unchanged, plus storage buckets, an email provider, CI and an RLS test harness.
- **Phase 2:** add teams, CSAT collection, the background job mechanism, and a basic widget with no AI as the inbound channel.
- **Phase 3:** add the AI to the existing widget (RAG, handoff, copilot). The central demo works at the end of this phase.
- **Phase 4:** unchanged, with Stretch items clearly marked.
