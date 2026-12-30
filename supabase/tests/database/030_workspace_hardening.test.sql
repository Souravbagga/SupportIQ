-- Hardening from the Phase 1 security review: invitations need a confirmed
-- email, time zones must be IANA names, and workspace creation is capped.
begin;

create extension if not exists pgtap with schema extensions;

select plan(15);

insert into auth.users (id, email, raw_user_meta_data, is_anonymous, email_confirmed_at) values
  ('f0000000-0000-0000-0000-000000000001', 'owner@example.test', '{"full_name": "Owner"}', false, now()),
  ('f0000000-0000-0000-0000-000000000002', 'unconfirmed@example.test', '{"full_name": "Una"}', false, null),
  ('f0000000-0000-0000-0000-000000000003', 'busy@example.test', '{"full_name": "Busy"}', false, now());

insert into public.workspaces (id, name, slug, created_by) values
  ('33333333-0000-0000-0000-000000000003', 'Cove', 'cove', 'f0000000-0000-0000-0000-000000000001');
insert into public.workspace_members (workspace_id, user_id, role) values
  ('33333333-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-000000000001', 'owner');

insert into public.workspace_invitations (workspace_id, email, role, token_hash, invited_by) values
  ('33333333-0000-0000-0000-000000000003', 'unconfirmed@example.test', 'agent',
   encode(sha256(convert_to('una-token', 'UTF8')), 'hex'), 'f0000000-0000-0000-0000-000000000001');

-- "busy" already created 10 workspaces.
insert into public.workspaces (name, slug, created_by)
select 'Busy ' || n, 'busy-' || n, 'f0000000-0000-0000-0000-000000000003'
from generate_series(1, 10) as n;

create function pg_temp.sign_in(uid uuid, email text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid, 'email', email, 'role', 'authenticated', 'is_anonymous', false)::text,
    true);
$$;
grant execute on function pg_temp.sign_in(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Invitations need a confirmed email
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('f0000000-0000-0000-0000-000000000002', 'unconfirmed@example.test');
select throws_ok($$select public.accept_invitation('una-token')$$, 'P0001',
  'Confirm your email address first, then open the invite link again.',
  'an unconfirmed account cannot accept, even with the right email');
reset role;
select is((select count(*)::int from public.workspace_members
           where user_id = 'f0000000-0000-0000-0000-000000000002'), 0, 'and it did not join');

update auth.users set email_confirmed_at = now() where id = 'f0000000-0000-0000-0000-000000000002';
set local role authenticated;
select pg_temp.sign_in('f0000000-0000-0000-0000-000000000002', 'unconfirmed@example.test');
select is(public.accept_invitation('una-token'), 'cove', 'after confirming, the same account can accept');
reset role;

-- ---------------------------------------------------------------------------
-- Time zones: IANA names only
-- ---------------------------------------------------------------------------
select throws_ok($$update public.workspaces set timezone = 'XYZ+5' where slug = 'cove'$$, '22023', null, 'POSIX strings are rejected');
select throws_ok($$update public.workspaces set timezone = 'PST' where slug = 'cove'$$, '22023', null, 'abbreviations are rejected');
select throws_ok($$update public.workspaces set timezone = 'posix/Europe/London' where slug = 'cove'$$, '22023', null, 'posix/ copies are rejected');
select lives_ok($$update public.workspaces set timezone = 'America/Argentina/Buenos_Aires' where slug = 'cove'$$, 'region names are accepted');
select lives_ok($$update public.workspaces set timezone = 'UTC' where slug = 'cove'$$, 'UTC is accepted');
-- Postgres itself accepts these POSIX-style forms; browsers cannot use them.
select throws_ok($$update public.workspaces set timezone = 'America/New_York+5' where slug = 'cove'$$, '22023', null, 'a region name with an offset is rejected');
select throws_ok($$update public.workspaces set timezone = 'Europe/London5' where slug = 'cove'$$, '22023', null, 'a region name with a number is rejected');
select throws_ok($$update public.workspaces set timezone = 'Foo/Bar' where slug = 'cove'$$, '22023', null, 'a made-up region is rejected');
select lives_ok($$update public.workspaces set timezone = 'Etc/GMT+5' where slug = 'cove'$$, 'fixed-offset Etc names are accepted');
select cmp_ok((select count(*) from private.time_zone_names), '>', 300::bigint, 'the region list was filled');

-- ---------------------------------------------------------------------------
-- At most 10 workspaces per creator
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('f0000000-0000-0000-0000-000000000003', 'busy@example.test');
select throws_ok($$select public.create_workspace('Eleven', 'busy-eleven')$$, 'P0001',
  'You can create up to 10 workspaces.', 'the 11th workspace is refused');
select pg_temp.sign_in('f0000000-0000-0000-0000-000000000001', 'owner@example.test');
select lives_ok($$select public.create_workspace('Second', 'cove-two')$$, 'others are unaffected');
reset role;

select * from finish();
rollback;
