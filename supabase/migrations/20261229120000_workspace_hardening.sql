-- Hardening after the Phase 1 security review (see D-020).
--
-- 1. accept_invitation checks the caller's *confirmed* email in auth.users,
--    not the email claim in the token. With email confirmation turned off,
--    anyone could otherwise sign up as the invited address and join.
-- 2. Time zones must be IANA region names (Europe/London). Postgres also
--    accepts POSIX strings and abbreviations (XYZ+5, PST), which browsers and
--    Node's Intl reject, so pages formatting dates would fail.
-- 3. One user can create at most 10 workspaces (stops address squatting).

create or replace function private.validate_workspace_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone)
     or new.timezone !~ '^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$'
     or new.timezone ~ '^(posix|right)/' then
    raise exception 'Unknown time zone: %', new.timezone using errcode = '22023';
  end if;
  return new;
end;
$$;

create or replace function public.create_workspace(p_name text, p_slug text, p_timezone text default 'UTC')
returns public.workspaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_real_user();
  ws public.workspaces;
begin
  if (select count(*) from public.workspaces w where w.created_by = uid) >= 10 then
    raise exception 'You can create up to 10 workspaces.' using errcode = 'P0001', hint = 'limit';
  end if;

  insert into public.workspaces (name, slug, timezone, created_by)
  values (btrim(p_name), lower(btrim(p_slug)), coalesce(nullif(p_timezone, ''), 'UTC'), uid)
  returning * into ws;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (ws.id, uid, 'owner');

  return ws;
end;
$$;

create or replace function public.accept_invitation(p_token text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_real_user();
  caller_email text;
  caller_confirmed_at timestamptz;
  inv public.workspace_invitations;
  ws_slug text;
begin
  -- The account's own email, and whether its owner proved they receive it.
  select lower(u.email), u.email_confirmed_at into caller_email, caller_confirmed_at
  from auth.users u
  where u.id = uid;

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
  if lower(inv.email) <> coalesce(caller_email, '') then
    raise exception 'This invitation is for a different email address.' using errcode = 'P0001', hint = 'wrong_email';
  end if;
  if caller_confirmed_at is null then
    raise exception 'Confirm your email address first, then open the invite link again.' using errcode = 'P0001', hint = 'unconfirmed';
  end if;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, uid, inv.role)
  on conflict (workspace_id, user_id) do nothing;

  update public.workspace_invitations set accepted_at = now() where id = inv.id;

  select w.slug::text into ws_slug from public.workspaces w where w.id = inv.workspace_id;
  return ws_slug;
end;
$$;
