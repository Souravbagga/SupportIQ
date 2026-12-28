-- Module 1.3: one profile row per real (non-anonymous) user.

-- Internal helpers live in `private`, a schema the API (PostgREST) doesn't
-- expose, so they can never be called over HTTP (see ARCHITECTURE.md §4).
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Keeps updated_at current on any table that uses it.
create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  -- Set by the app once avatar uploads exist; https only.
  avatar_url text check (
    avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 2048)
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public details of a signed-up user. Created by the on_auth_user_created trigger.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function private.set_updated_at();

-- Row Level Security: a user sees and edits only their own profile.
-- Teammates' profiles become visible through workspace membership in Module 1.4.
alter table public.profiles enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert or delete policies: the trigger creates rows and deleting the
-- auth user removes them (on delete cascade).

-- Table privileges on top of RLS: signed-out visitors get nothing, and
-- signed-in users may change only their name (avatar_url opens up with uploads).
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

-- Creates the profile when someone signs up. SECURITY DEFINER because the new
-- user has no session yet; it only ever inserts the row for NEW.id.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_anonymous then
    return new;
  end if;

  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 100)
  );

  return new;
end;
$$;

-- Belt and braces: Supabase grants EXECUTE on new functions by default.
revoke execute on function private.handle_new_user() from public, anon, authenticated;
revoke execute on function private.set_updated_at() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Profiles for anyone who signed up before this migration ran. Safe to repeat.
insert into public.profiles (id, full_name)
select id, left(btrim(coalesce(raw_user_meta_data ->> 'full_name', '')), 100)
from auth.users
where not coalesce(is_anonymous, false)
on conflict (id) do nothing;
