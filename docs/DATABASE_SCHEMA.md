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
