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

Teammates' profiles become readable through shared workspace membership in Module 1.4.

**Functions and triggers** (in the `private` schema, which the API doesn't expose)

- `private.handle_new_user()`: `SECURITY DEFINER` trigger on `auth.users` insert. Creates the profile with the trimmed `full_name` from sign-up metadata; skips anonymous users.
- `private.set_updated_at()`: generic `updated_at` trigger, reused by later tables.

pgTAP: `010_profiles.test.sql` (21 tests: trigger, RLS isolation between two users, column privileges, checks, private schema and function privileges).
