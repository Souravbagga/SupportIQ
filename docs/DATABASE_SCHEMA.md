# Database schema

What exists in the database right now, table by table. Updated with every migration. The plan for later tables is in [ARCHITECTURE.md](ARCHITECTURE.md) §5.

Migrations: [supabase/migrations](../supabase/migrations) · Tests: [supabase/tests/database](../supabase/tests/database) · Types: `src/types/database.ts` (`pnpm db:types`)

## `public.profiles` (Module 1.3)

One row per real (non-anonymous) user, created automatically at sign-up.

| Column                    | Type          | Notes                                                     |
| ------------------------- | ------------- | --------------------------------------------------------- |
| `id`                      | `uuid` PK     | = `auth.users.id`; deleting the auth user deletes the row |
| `full_name`               | `text`        | Not null, default `''`, at most 100 characters            |
| `avatar_url`              | `text`        | Nullable, at most 2048 characters (uploads: later)        |
| `created_at`/`updated_at` | `timestamptz` | `updated_at` kept current by a trigger                    |

**Who can do what**

| Action         | Signed-out (`anon`) | Signed-in (`authenticated`)                         |
| -------------- | ------------------- | --------------------------------------------------- |
| Read           | No                  | Own row only (RLS)                                  |
| Update         | No                  | Own row, only `full_name` and `avatar_url`          |
| Insert, delete | No                  | No (the trigger inserts; account deletion cascades) |

Since Module 1.4, users can also read the profiles of people who share a workspace with them (`private.shares_workspace_with`).

**Functions and triggers** (in the `private` schema, which the API doesn't expose)

- `private.handle_new_user()`: `SECURITY DEFINER` trigger on `auth.users` insert. Creates the profile with the trimmed `full_name` from sign-up metadata; skips anonymous users.
- `private.set_updated_at()`: generic `updated_at` trigger, reused by later tables.

pgTAP: `010_profiles.test.sql` (21 tests: trigger, RLS isolation between two users, column privileges, checks, private schema and function privileges).

## Workspaces (Module 1.4)

Migration `20261228120000_workspaces.sql`. Every later tenant table gets a `workspace_id` and RLS built on the helpers below.

### `public.workspaces`

| Column                      | Type          | Notes                                                                                                           |
| --------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------- |
| `id`                        | `uuid` PK     |                                                                                                                 |
| `name`                      | `text`        | 2–80 characters, trimmed                                                                                        |
| `slug`                      | `citext`      | Unique, 3–40, `a-z 0-9` and single dashes; app route words are reserved (`login`, `w`, `api`…)                  |
| `timezone`                  | `text`        | Default `UTC`; a trigger rejects names Postgres doesn't know                                                    |
| `business_hours`            | `jsonb`       | Object, default `{}`. Open days only, e.g. `{"mon": {"open": "09:00", "close": "17:00"}}`; validated by the app |
| `brand_color`               | `text`        | Nullable, `#rrggbb`                                                                                             |
| `website_url`               | `text`        | Nullable, `http(s)://`, at most 2048                                                                            |
| `onboarding_completed_at`   | `timestamptz` | Set when the owner finishes onboarding (Module 1.5)                                                             |
| `created_by`                | `uuid`        | → `profiles`, set null if that user is deleted                                                                  |
| `created_at` / `updated_at` | `timestamptz` | `updated_at` kept current by a trigger                                                                          |

### `public.workspace_members`

Primary key (`workspace_id`, `user_id`); `role` is `workspace_role` (`owner`, `admin`, `agent`). A trigger (`private.ensure_workspace_has_owner`) refuses any change that would leave a workspace without an owner (error hint `last_owner`).

### `public.workspace_invitations`

`email` (citext), `role` (never `owner`), `token_hash` (SHA-256 of the link's token; the raw token is never stored), `invited_by`, `expires_at` (7 days), `accepted_at`, `revoked_at`. At most one pending invitation per email per workspace.

### Who can do what

| Table / action          | Owner                      | Admin                      | Agent      | Not a member |
| ----------------------- | -------------------------- | -------------------------- | ---------- | ------------ |
| Read workspace, members | Yes                        | Yes                        | Yes        | Nothing      |
| Update workspace        | Yes (listed columns only)  | Yes                        | No         | No           |
| Delete workspace        | Yes                        | No                         | No         | No           |
| Change a member's role  | Admin/agent rows           | Admin/agent rows           | No         | No           |
| Remove a member         | Admin/agent rows, or leave | Admin/agent rows, or leave | Leave only | No           |
| Read / revoke invites   | Yes                        | Yes                        | No         | No           |

Nobody can set `role = 'owner'` directly: ownership moves only through `transfer_ownership`. Inserts go only through the functions below.

### Functions

Callable by signed-in users (`SECURITY DEFINER`, `search_path = ''`, each checks the caller itself):

- `create_workspace(name, slug, timezone)`: creates the workspace and makes the caller its owner, in one transaction.
- `is_workspace_slug_available(slug)`: for the live check in forms.
- `get_workspace_members(workspace_id)`: members with name and email (emails live in `auth.users`), members only.
- `create_invitation(workspace_id, email, role)`: owner/admin only; replaces an older pending invite for that email; returns the raw token once.
- `get_invitation(token)`: also for signed-out visitors; returns workspace name, inviter, email, role and status.
- `accept_invitation(token)`: checks the token, expiry and that the caller's email matches; adds the member; returns the slug.
- `transfer_ownership(workspace_id, new_owner)`: owner only; the new owner must be a member; the old owner becomes admin.

Helpers in `private` (used by the policies): `is_workspace_member`, `has_workspace_role`, `shares_workspace_with`, `require_real_user`.

Hardening (`20261229120000_workspace_hardening.sql`): `accept_invitation` requires a confirmed email; time zones must be IANA names; at most 10 workspaces per creator; a user who is the only owner of a workspace can't be deleted until ownership moves (D-020).

Fast time zone check (`20261230120000_fast_timezone_check.sql`): valid names are copied once from `pg_timezone_names` into `private.time_zone_names` (primary key `name`, about 550 rows, no access for app roles), and the workspace trigger looks names up there. Reading `pg_timezone_names` on every save read about 600 files and could take over 8 seconds on a cold server, hitting the statement timeout.

pgTAP: `030_workspace_hardening.test.sql` (15 tests) and `020_workspaces.test.sql` (66 tests: isolation between two workspaces, every role's rights, owner guard, slugs, invitations end to end, ownership transfer, delete cascade).

## Support data (Module 2.1)

Migration: `20261231120000_support_core.sql`. The model follows D-001: a **conversation** is the thread with a customer, a **ticket** is the work item for it (1:1), and every message, reply and internal note lives in **messages**.

Enums: `ticket_status` (`open`, `in_progress`, `pending_customer`, `resolved`, `closed`), `ticket_priority` (`low`, `normal`, `high`, `urgent`), `message_type` (`customer`, `agent`, `ai`, `internal_note`, `system`), `conversation_channel` (`widget`, `manual`).

| Table               | One row is…                            | Notes                                                                                                                                                                                                                                 |
| ------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `customers`         | a person who contacts the workspace    | `name`, `email` (citext, unique per workspace when set), `phone`, `notes`, `last_seen_at`                                                                                                                                             |
| `conversations`     | a thread with one customer             | `customer_id`, `channel`, `last_message_at` (moved by a trigger on each message)                                                                                                                                                      |
| `tickets`           | the work item for one conversation     | `number` (#1, #2… per workspace), `subject`, `status`, `priority`, `category_id`, `assignee_id`, `created_by`, SLA deadlines (filled in 2.6), `first_response_at`, `resolved_at`, `closed_at`, `csat_score`/`csat_comment`, `version` |
| `messages`          | one message                            | `type`, `author_user_id` (always the caller, set by a trigger), `body` (1–10,000 chars), `search` (full-text vector). Never edited or deleted                                                                                         |
| `ticket_events`     | one change in a ticket's history       | `kind` (`created`, `status`, `priority`, `category`, `assignee`, `subject`, `tag_added`, `tag_removed`), `from_value`, `to_value`, `actor_user_id`. Written only by triggers                                                          |
| `tags`              | a label                                | `name` (unique per workspace, any case), `color`                                                                                                                                                                                      |
| `ticket_tags`       | a tag on a ticket                      | adding or removing one writes history                                                                                                                                                                                                 |
| `customer_tags`     | a tag on a customer                    |                                                                                                                                                                                                                                       |
| `ticket_categories` | a category                             | `name` (unique per workspace, any case)                                                                                                                                                                                               |
| `attachments`       | a file on a message                    | `storage_path` must be `<workspace_id>/<message_id>/…`; up to 10 MB; files in the private `attachments` bucket                                                                                                                        |
| `sla_policies`      | the deadline rule for one priority     | created with each workspace: urgent 30 min / 4 h, high 1 h / 8 h, normal 4 h / 24 h, low 8 h / 48 h (first response / resolution, business-hours minutes)                                                                             |
| `notifications`     | one in-app notification for one person | `kind`, `ticket_id`, `read_at`. Created by the system (2.5, 2.6)                                                                                                                                                                      |
| `widget_settings`   | the chat widget setup of a workspace   | created with each workspace, switched off; `allowed_origins`, `greeting`                                                                                                                                                              |

`private.ticket_counters` holds each workspace's last ticket number; only `create_ticket` touches it, so numbers never repeat even when two tickets are created at once.

**Links stay inside one workspace:** every reference between these tables includes `workspace_id` (composite foreign keys). A ticket can't point to another workspace's customer, category or assignee, and a tag can't be put on another workspace's ticket. Removing a member unassigns their tickets (the change is recorded in the history).

**Two agents editing at once:** `version` goes up whenever someone changes the subject, status, priority, category or assignee. The app saves with "where version = what I saw", so a stale save changes nothing and the agent is asked to refresh. Automatic changes (like the first-response time after a reply) don't move the version.

### Who can do what (support data)

| Action                                                            | Owner / Admin | Agent | Other workspaces, widget visitors |
| ----------------------------------------------------------------- | ------------- | ----- | --------------------------------- |
| Read customers, conversations, tickets, messages, history, tags   | Yes           | Yes   | Nothing                           |
| Create tickets (`create_ticket`), add customers, reply, add notes | Yes           | Yes   | No                                |
| Change ticket subject, status, priority, category, assignee       | Yes           | Yes   | No                                |
| Tag tickets and customers, create tags                            | Yes           | Yes   | No                                |
| Delete tickets, customers; rename or delete tags                  | Yes           | No    | No                                |
| Manage categories, SLA rules, widget settings                     | Yes           | No    | No                                |
| Post as the customer, edit or delete messages, write history      | No            | No    | No                                |
| Read and mark notifications                                       | Own only      | Own   | No                                |
| Upload and read attachment files                                  | Yes           | Yes   | No                                |

Only the listed columns are writable at all (column privileges): for example nobody can change a ticket's number, workspace or customer rating through the API. Widget visitors have no table access here; the widget gets its own functions in 2.4.

### Functions

- `create_ticket(workspace_id, subject, message, customer_id | customer_name + customer_email, priority, category_id, assignee_id)`: members only. Reuses the customer with that email or adds one, then creates the conversation, the next ticket number, the ticket and the first (customer) message in one transaction. Returns the ticket id and number.

Triggers: new workspaces get SLA rules and widget settings (existing ones got them in the migration); ticket and tag changes write `ticket_events`; messages set their author, move `last_message_at`, and an agent's first reply sets `first_response_at`.

pgTAP: `040_support_core.test.sql` (77 tests: isolation between two workspaces, widget visitors see nothing, every role's rights, numbering per workspace, customer reuse by email, history with actor, optimistic locking, column locks, tags across workspaces, attachments and storage folders, member removal unassigns, workspace delete cascades).
