# Phase 2 — Core Customer Support System

**Status:** Approved 2026-12-30. Module 2.1 in progress.
**Completion criterion (from the handover):** A business can manage real customer support tickets from creation through resolution without depending on AI.

See [DECISIONS.md](DECISIONS.md) for the reasoning behind the choices below, especially D-001 (conversations and tickets), D-002 (a basic widget in Phase 2), D-003 (widget visitor identity), D-004 (background jobs) and D-022 (deploy later).

---

## 1. Phase objective

Turn SupportIQ from "sign up and invite your team" into a working help desk:

- customers write in through a small chat widget on the business's website (no AI yet)
- agents see every conversation in a shared inbox, reply, add private notes, and move tickets from open to resolved
- each customer has a profile with their history
- tickets get deadlines (SLA) based on priority and business hours
- everything updates live, and two agents can't unknowingly answer the same customer at once
- a dashboard shows real numbers from all of the above

No fake data: every number and list comes from real tickets.

---

## 2. What you'll need to do (your actions)

| #   | Action                                                                                  | Needed by |
| --- | --------------------------------------------------------------------------------------- | --------- |
| P6  | `pnpm db:push` after each module that adds a migration (I'll say so in bold each time)  | 2.1, 2.6  |
| P7  | Supabase dashboard: switch on **Anonymous sign-ins** (lets website visitors chat)       | 2.4       |
| P8  | A free **Cloudflare Turnstile** key (a captcha that stops bots from abusing the widget) | 2.4       |
| P9  | A manual check at the end of each module, like the two-account check                    | Each      |

No OpenAI key, Vercel or email domain in Phase 2.

---

## 3. Modules, in build order

The handover lists the dashboard first, but it can only show numbers once tickets exist, so it comes last. The data model comes first, so the database changes happen in one go.

| Module                      | What you'll be able to do                                                                                                                                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **2.1 Support data model**  | Nothing visible yet. All Phase 2 tables, their security rules (RLS), ticket numbering (#1, #2, … per workspace), the attachments storage bucket, and the database tests for all of them. **One migration, one `db:push`.**                                                                                                          |
| **2.2 Inbox and tickets**   | The inbox with views (All, Assigned to me, Unassigned, Open, Pending, Resolved), search and filters. The ticket page: conversation timeline, reply, internal notes, status, priority, category, assignee, tags, history, reopen, attachments. Agents can create a ticket by hand (for example after a phone call).                  |
| **2.3 Customers**           | Customer directory with search, customer profile (contact details, tags), their conversations and tickets, and an activity timeline.                                                                                                                                                                                                |
| **2.4 Chat widget (no AI)** | A script the business pastes into its website. Visitors open a chat, leave their name and email (optional), send messages and get agents' replies. After a ticket is resolved, the visitor can rate the help (this is the "customer satisfaction" number). Protected by an allowed-websites list, rate limits and the captcha (P8). |
| **2.5 Live updates**        | New messages and ticket changes appear without refreshing. "Someone else is typing or viewing" warnings stop two agents replying at once. In-app notifications (new ticket, assigned to you, customer replied).                                                                                                                     |
| **2.6 SLA**                 | Deadline rules per priority (Urgent 30 min, High 1 h, Normal 4 h first response; editable). Deadlines count business hours only. Warning and breach badges in the inbox. A database timer (`pg_cron`) checks deadlines every minute and sends the notifications. **Adds database functions, so one more `db:push`.**                |
| **2.7 Team**                | Agent directory with availability (online, away, offline), assigned tickets, workload, and basic performance (tickets resolved, response times). Inviting and roles already exist from Phase 1 and move into this page.                                                                                                             |
| **2.8 Dashboard**           | Total, open, pending and resolved tickets; average first-response and resolution time; customer satisfaction; ticket trend chart; recent activity; agent workload. All from real data, with honest empty states.                                                                                                                    |
| **Phase 2 close**           | Independent security review, accessibility checks on every new screen, docs, and your end-to-end check: chat as a customer on a test page → answer as an agent → resolve → rate.                                                                                                                                                    |

---

## 4. The data model (Module 2.1)

All tables have `workspace_id` and RLS, like Phase 1. Links between tables include `workspace_id` too ("composite foreign keys"), so a ticket in workspace A can never point to a customer or agent in workspace B, even by mistake.

| Table                                  | One row is…                                    | Main columns                                                                                                                        |
| -------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `customers`                            | a person who contacts the business             | name, email (unique per workspace), phone, notes, last seen                                                                         |
| `conversations`                        | a message thread with one customer (D-001)     | customer, channel (`widget`, `manual`), last message time                                                                           |
| `tickets`                              | the work item for a conversation (1:1, D-001)  | number, subject, status, priority, category, assignee, SLA deadlines, first response / resolved / closed times, satisfaction rating |
| `messages`                             | one message in a conversation                  | type (`customer`, `agent`, `ai`, `internal_note`, `system`), author, body                                                           |
| `ticket_events`                        | one change in a ticket's history               | who, what (status, assignee, priority, tags…), old and new value                                                                    |
| `tags`, `ticket_tags`, `customer_tags` | a label, and which tickets / customers have it | name, colour                                                                                                                        |
| `ticket_categories`                    | a category the workspace uses                  | name                                                                                                                                |
| `attachments`                          | a file attached to a message                   | storage path, name, size, type (files live in Supabase Storage, private, signed links only)                                         |
| `sla_policies`                         | the deadline rule for one priority             | first-response minutes, resolution minutes                                                                                          |
| `notifications`                        | one in-app notification for one user           | kind, ticket, read time                                                                                                             |
| `widget_settings`                      | the widget setup for a workspace               | allowed websites, greeting, on/off                                                                                                  |

Statuses: Open, In progress, Pending customer, Resolved, Closed. Priorities: Low, Normal, High, Urgent.

**Who can see what:** every member of a workspace sees its tickets and customers (it's a shared inbox). Internal notes are never shown to customers. A widget visitor sees only their own conversation, and never internal notes. Only owners and admins can change SLA rules, categories and widget settings.

**Why one big migration:** you asked for the database to be done in one go, so every Phase 2 table is created in 2.1, and later modules use them without changing them. Some later modules still add database _functions or rules_ (not tables), which also go through a migration: the widget's own functions (2.4), live-update permissions and notification rules (2.5), and the deadline maths and timer (2.6). Each time, I'll ask for `db:push` in bold at the top of my message.

---

## 5. Architecture involved

- **Ticket updates go through database functions** (D-014). For example, "change status" updates the ticket and writes its history row in one step, so history can't go missing.
- **Two agents editing the same ticket:** each update says which version of the ticket it saw. If someone else changed it in between, the second agent is told to refresh instead of overwriting.
- **Widget:** a tiny script on the business's site opens an iframe served by SupportIQ (`/widget/[workspaceId]`, D-007), so the host site's styles and code can't interfere. Visitors get an anonymous Supabase session (D-003), so the same RLS rules protect them. I'll confirm the details against the current Supabase docs at the start of 2.4 and explain them before building.
- **Live updates:** Supabase Realtime. Authorization comes from RLS, so a user only receives events for their own workspaces.
- **Background timer:** `pg_cron` inside Postgres (D-004), no extra service.
- **Rich text:** messages are plain text with safe formatting; anything shown as HTML is sanitized first, so a customer can't inject scripts into an agent's screen.
- **New libraries** (each explained before it's added): a chart library for the dashboard (2.8), and possibly Turnstile's React component (2.4).

---

## 6. Testing

Same standard as Phase 1, for every module:

- **Database (pgTAP):** every new security rule, including "workspace A can't see workspace B's tickets", "a visitor can't read another visitor's chat" and "customers never see internal notes".
- **Unit tests (Vitest):** forms, validation, SLA time maths (business hours, weekends, time zones).
- **Browser tests (Playwright):** the main journey of each module, plus accessibility scans.
- **Before I ask you to push:** the full CI test set runs on this computer first, including the signed-in journeys.
- **Your manual check** at the end of each module.

---

## 7. Not in Phase 2

- AI anything (Phase 3): knowledge base, AI answers, copilot, categorization.
- Email: sending replies to customers by email, and email notifications (no domain yet, D-022). Replies reach customers through the widget.
- Deploy (D-022).
- The design pass: screens get clean, consistent styling as they're built, and the full visual redesign stays where it was agreed (after the app works).
