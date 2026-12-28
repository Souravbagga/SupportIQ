-- Module 1.4: workspaces (tenants), their members and invitations.
-- Tenant isolation rules: docs/ARCHITECTURE.md §4. Access matrix: docs/DATABASE_SCHEMA.md.

create extension if not exists citext with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- RLS policies run as the signed-in user, so the helper functions they call
-- need USAGE on `private`. The schema is still not served by the API
-- (only `public` is), so nothing in it can be called over HTTP.
grant usage on schema private to authenticated;

create type public.workspace_role as enum ('owner', 'admin', 'agent');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  slug extensions.citext not null unique check (
    char_length(slug) between 3 and 40
    and slug ~ '^[a-z0-9](-?[a-z0-9])*$'
    and slug not in (
      'account', 'admin', 'api', 'app', 'auth', 'create', 'dashboard', 'dev', 'help',
      'invite', 'login', 'new', 'onboarding', 'settings', 'signup', 'support', 'w', 'www'
    )
  ),
  timezone text not null default 'UTC' check (char_length(timezone) <= 64),
  business_hours jsonb not null default '{}'::jsonb check (jsonb_typeof(business_hours) = 'object'),
  brand_color text check (brand_color ~ '^#[0-9a-f]{6}$'),
  website_url text check (website_url ~ '^https?://' and char_length(website_url) <= 2048),
  onboarding_completed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.workspaces is 'A customer business using SupportIQ (the tenant). Created only by create_workspace().';

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.workspace_role not null,
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create index workspace_members_user_id_idx on public.workspace_members (user_id);

comment on table public.workspace_members is 'Who belongs to which workspace, and their role. Later tables reference (workspace_id, user_id).';

create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email extensions.citext not null check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+$'),
  role public.workspace_role not null check (role <> 'owner'),
  -- SHA-256 (hex) of a random token. The raw token is shown once, in the invite link.
  token_hash text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

-- At most one open invite per email per workspace.
create unique index workspace_invitations_pending_email_idx
  on public.workspace_invitations (workspace_id, email)
  where accepted_at is null and revoked_at is null;

create index workspace_invitations_workspace_id_idx on public.workspace_invitations (workspace_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger workspaces_set_updated_at
  before update on public.workspaces
  for each row execute function private.set_updated_at();

-- Rejects unknown time zone names ("at time zone" raises for them).
create function private.validate_workspace_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform now() at time zone new.timezone;
  return new;
exception
  when invalid_parameter_value then
    raise exception 'Unknown time zone: %', new.timezone using errcode = '22023';
end;
$$;

create trigger workspaces_validate_timezone
  before insert or update of timezone on public.workspaces
  for each row execute function private.validate_workspace_timezone();

-- A workspace must always keep at least one owner. Skipped when the whole
-- workspace is being deleted (its members go with it).
create function private.ensure_workspace_has_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role <> 'owner' then
    return null;
  end if;
  if not exists (select 1 from public.workspaces w where w.id = old.workspace_id) then
    return null;
  end if;
  if not exists (
    select 1 from public.workspace_members m
    where m.workspace_id = old.workspace_id and m.role = 'owner'
  ) then
    raise exception 'A workspace needs at least one owner. Transfer ownership first.'
      using errcode = 'P0001', hint = 'last_owner';
  end if;
  return null;
end;
$$;

create trigger workspace_members_keep_an_owner
  after update of role or delete on public.workspace_members
  for each row execute function private.ensure_workspace_has_owner();

revoke execute on function private.validate_workspace_timezone() from public, anon, authenticated;
revoke execute on function private.ensure_workspace_has_owner() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS helpers (SECURITY DEFINER so policies on workspace_members can use them
-- without recursing into their own policies)
-- ---------------------------------------------------------------------------

create function private.is_workspace_member(ws uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid())
  );
$$;

create function private.has_workspace_role(ws uuid, roles public.workspace_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.workspace_members m
    where m.workspace_id = ws and m.user_id = (select auth.uid()) and m.role = any (roles)
  );
$$;

create function private.shares_workspace_with(other_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members mine
    join public.workspace_members theirs on theirs.workspace_id = mine.workspace_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = other_user
  );
$$;

revoke execute on function private.is_workspace_member(uuid) from public, anon;
revoke execute on function private.has_workspace_role(uuid, public.workspace_role[]) from public, anon;
revoke execute on function private.shares_workspace_with(uuid) from public, anon;
grant execute on function private.is_workspace_member(uuid) to authenticated;
grant execute on function private.has_workspace_role(uuid, public.workspace_role[]) to authenticated;
grant execute on function private.shares_workspace_with(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invitations enable row level security;

-- workspaces
create policy "Members can read their workspaces"
  on public.workspaces for select to authenticated
  using (private.is_workspace_member(id));

create policy "Owners and admins can update their workspace"
  on public.workspaces for update to authenticated
  using (private.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]))
  with check (private.has_workspace_role(id, array['owner', 'admin']::public.workspace_role[]));

create policy "Owners can delete their workspace"
  on public.workspaces for delete to authenticated
  using (private.has_workspace_role(id, array['owner']::public.workspace_role[]));

-- workspace_members
create policy "Members can see their teammates"
  on public.workspace_members for select to authenticated
  using (private.is_workspace_member(workspace_id));

-- Owners change anyone's role; admins only non-owners. Nobody grants "owner"
-- here: that's transfer_ownership().
create policy "Owners and admins can change roles"
  on public.workspace_members for update to authenticated
  using (
    private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[])
    or (
      private.has_workspace_role(workspace_id, array['admin']::public.workspace_role[])
      and role <> 'owner'
    )
  )
  with check (role <> 'owner');

-- Owners remove anyone, admins remove non-owners, and anyone can leave.
create policy "Owners and admins can remove members, anyone can leave"
  on public.workspace_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or private.has_workspace_role(workspace_id, array['owner']::public.workspace_role[])
    or (
      private.has_workspace_role(workspace_id, array['admin']::public.workspace_role[])
      and role <> 'owner'
    )
  );

-- workspace_invitations
create policy "Owners and admins can see invitations"
  on public.workspace_invitations for select to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

create policy "Owners and admins can revoke pending invitations"
  on public.workspace_invitations for update to authenticated
  using (
    private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[])
    and accepted_at is null and revoked_at is null
  )
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- profiles: teammates can now see each other's name.
create policy "Users can read teammates' profiles"
  on public.profiles for select to authenticated
  using (private.shares_workspace_with(id));

-- Table privileges on top of RLS. Inserts happen only inside the functions below.
revoke all on public.workspaces, public.workspace_members, public.workspace_invitations from anon, authenticated;
grant select, delete on public.workspaces to authenticated;
grant update (name, slug, timezone, business_hours, brand_color, website_url, onboarding_completed_at)
  on public.workspaces to authenticated;
grant select, delete on public.workspace_members to authenticated;
grant update (role) on public.workspace_members to authenticated;
-- token_hash is never readable through the API.
grant select (id, workspace_id, email, role, invited_by, expires_at, accepted_at, revoked_at, created_at)
  on public.workspace_invitations to authenticated;
grant update (revoked_at) on public.workspace_invitations to authenticated;

-- ---------------------------------------------------------------------------
-- Functions the app calls (RPCs). SECURITY DEFINER: each one checks the
-- caller itself and only touches the workspace it was asked about.
-- ---------------------------------------------------------------------------

-- Raises unless the caller is a signed-in, non-anonymous user.
create function private.require_real_user()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in to do this.' using errcode = '42501';
  end if;
  return uid;
end;
$$;

revoke execute on function private.require_real_user() from public, anon;
grant execute on function private.require_real_user() to authenticated;

-- Creates a workspace with the caller as its owner, in one transaction.
create function public.create_workspace(p_name text, p_slug text, p_timezone text default 'UTC')
returns public.workspaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_real_user();
  ws public.workspaces;
begin
  insert into public.workspaces (name, slug, timezone, created_by)
  values (btrim(p_name), lower(btrim(p_slug)), coalesce(nullif(p_timezone, ''), 'UTC'), uid)
  returning * into ws;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws.id, uid, 'owner');

  return ws;
end;
$$;

-- Whether a web address is free. Reveals only that a slug is taken, which the
-- URL itself would reveal anyway.
create function public.is_workspace_slug_available(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.workspaces w where w.slug = lower(btrim(p_slug)));
$$;

-- Team list with emails (emails live in auth.users, which the API can't read).
create function public.get_workspace_members(p_workspace_id uuid)
returns table (user_id uuid, full_name text, email text, role public.workspace_role, joined_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, p.full_name, u.email::text, m.role, m.created_at
  from public.workspace_members m
  join public.profiles p on p.id = m.user_id
  join auth.users u on u.id = m.user_id
  where m.workspace_id = p_workspace_id
    and private.is_workspace_member(p_workspace_id)
  order by
    case m.role when 'owner' then 0 when 'admin' then 1 else 2 end,
    lower(p.full_name),
    m.created_at;
$$;

-- Creates an invitation and returns the raw token (shown once, in the link).
-- Owners invite admins or agents; admins too (never above their own role).
-- Replaces any older open invite for the same email.
create function public.create_invitation(p_workspace_id uuid, p_email text, p_role public.workspace_role)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_real_user();
  normalized_email text := lower(btrim(p_email));
  raw_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  if not private.has_workspace_role(p_workspace_id, array['owner', 'admin']::public.workspace_role[]) then
    raise exception 'Only owners and admins can invite people.' using errcode = '42501';
  end if;
  if p_role = 'owner' then
    raise exception 'Invite as admin or agent, then transfer ownership.' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.workspace_members m
    join auth.users u on u.id = m.user_id
    where m.workspace_id = p_workspace_id and lower(u.email) = normalized_email
  ) then
    raise exception 'That person is already a member.' using errcode = 'P0001', hint = 'already_member';
  end if;

  update public.workspace_invitations
  set revoked_at = now()
  where workspace_id = p_workspace_id and email = normalized_email
    and accepted_at is null and revoked_at is null;

  insert into public.workspace_invitations (workspace_id, email, role, token_hash, invited_by)
  values (p_workspace_id, normalized_email, p_role, encode(sha256(convert_to(raw_token, 'UTF8')), 'hex'), uid);

  return raw_token;
end;
$$;

-- What the invite page shows. Anyone holding the (secret) link may see which
-- workspace it's for, so signed-out visitors can decide to sign up.
create function public.get_invitation(p_token text)
returns table (
  workspace_name text,
  workspace_slug text,
  inviter_name text,
  email text,
  role public.workspace_role,
  status text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    w.name,
    w.slug::text,
    coalesce(p.full_name, ''),
    i.email::text,
    i.role,
    case
      when i.accepted_at is not null then 'accepted'
      when i.revoked_at is not null then 'revoked'
      when i.expires_at <= now() then 'expired'
      else 'pending'
    end
  from public.workspace_invitations i
  join public.workspaces w on w.id = i.workspace_id
  left join public.profiles p on p.id = i.invited_by
  where i.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
$$;

-- Joins the workspace. The caller's email must be the invited one.
create function public.accept_invitation(p_token text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_real_user();
  caller_email text := lower(coalesce((select auth.jwt()) ->> 'email', ''));
  inv public.workspace_invitations;
  ws_slug text;
begin
  select * into inv
  from public.workspace_invitations i
  where i.token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
  for update;

  if inv.id is null or inv.revoked_at is not null then
    raise exception 'This invitation is no longer valid.' using errcode = 'P0001', hint = 'invalid';
  end if;
  if inv.accepted_at is not null then
    raise exception 'This invitation was already used.' using errcode = 'P0001', hint = 'used';
  end if;
  if inv.expires_at <= now() then
    raise exception 'This invitation has expired.' using errcode = 'P0001', hint = 'expired';
  end if;
  if lower(inv.email) <> caller_email then
    raise exception 'This invitation is for a different email address.' using errcode = 'P0001', hint = 'wrong_email';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, uid, inv.role)
  on conflict (workspace_id, user_id) do nothing;

  update public.workspace_invitations set accepted_at = now() where id = inv.id;

  select w.slug::text into ws_slug from public.workspaces w where w.id = inv.workspace_id;
  return ws_slug;
end;
$$;

-- Makes another member the owner; the current owner becomes an admin.
create function public.transfer_ownership(p_workspace_id uuid, p_new_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_real_user();
begin
  if not private.has_workspace_role(p_workspace_id, array['owner']::public.workspace_role[]) then
    raise exception 'Only the owner can transfer ownership.' using errcode = '42501';
  end if;
  if p_new_owner = uid then
    raise exception 'You already own this workspace.' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.workspace_members m
    where m.workspace_id = p_workspace_id and m.user_id = p_new_owner
  ) then
    raise exception 'The new owner must already be a member.' using errcode = 'P0001', hint = 'not_member';
  end if;

  -- Promote first, so the workspace is never without an owner.
  update public.workspace_members set role = 'owner'
  where workspace_id = p_workspace_id and user_id = p_new_owner;
  update public.workspace_members set role = 'admin'
  where workspace_id = p_workspace_id and user_id = uid;
end;
$$;

-- Only signed-in users may call these; get_invitation also serves signed-out visitors.
revoke execute on function public.create_workspace(text, text, text) from public, anon;
revoke execute on function public.is_workspace_slug_available(text) from public, anon;
revoke execute on function public.get_workspace_members(uuid) from public, anon;
revoke execute on function public.create_invitation(uuid, text, public.workspace_role) from public, anon;
revoke execute on function public.accept_invitation(text) from public, anon;
revoke execute on function public.transfer_ownership(uuid, uuid) from public, anon;
revoke execute on function public.get_invitation(text) from public;

grant execute on function public.create_workspace(text, text, text) to authenticated;
grant execute on function public.is_workspace_slug_available(text) to authenticated;
grant execute on function public.get_workspace_members(uuid) to authenticated;
grant execute on function public.create_invitation(uuid, text, public.workspace_role) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
grant execute on function public.transfer_ownership(uuid, uuid) to authenticated;
grant execute on function public.get_invitation(text) to anon, authenticated;
