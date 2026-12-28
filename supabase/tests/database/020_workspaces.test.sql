-- Workspaces, members and invitations: tenant isolation, roles, owner guard,
-- and the RPCs. Five users:
--   alice  owner of Acme      bob    owner of Bolt (another tenant)
--   dana   admin in Acme      carl   agent in Acme
--   erin   no workspace (outsider, later invited to Acme)
begin;

create extension if not exists pgtap with schema extensions;

select plan(66);

-- ---------------------------------------------------------------------------
-- Fixtures (as the database owner)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data, is_anonymous, email_confirmed_at) values
  ('a0000000-0000-0000-0000-000000000001', 'alice@example.test', '{"full_name": "Alice"}', false, now()),
  ('b0000000-0000-0000-0000-000000000002', 'bob@example.test', '{"full_name": "Bob"}', false, now()),
  ('c0000000-0000-0000-0000-000000000003', 'carl@example.test', '{"full_name": "Carl"}', false, now()),
  ('d0000000-0000-0000-0000-000000000004', 'dana@example.test', '{"full_name": "Dana"}', false, now()),
  ('e0000000-0000-0000-0000-000000000005', 'erin@example.test', '{"full_name": "Erin"}', false, now());

insert into public.workspaces (id, name, slug) values
  ('11111111-0000-0000-0000-000000000001', 'Acme', 'acme'),
  ('22222222-0000-0000-0000-000000000002', 'Bolt', 'bolt');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('11111111-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'owner'),
  ('11111111-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004', 'admin'),
  ('11111111-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'agent'),
  ('22222222-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'owner');

-- Signs in as a fixture user for the statements that follow.
create function pg_temp.sign_in(uid uuid, email text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid, 'email', email, 'role', 'authenticated', 'is_anonymous', false)::text,
    true);
$$;
grant execute on function pg_temp.sign_in(uuid, text) to authenticated;

-- Runs an update/delete as the current user and returns how many rows it
-- changed (RLS silently skips rows the user may not touch).
create function pg_temp.affected(statement text) returns int language plpgsql as $$
declare
  n int;
begin
  execute statement;
  get diagnostics n = row_count;
  return n;
end;
$$;
grant execute on function pg_temp.affected(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Structure
-- ---------------------------------------------------------------------------
select ok((select relrowsecurity from pg_class where oid = 'public.workspaces'::regclass), 'RLS on workspaces');
select ok((select relrowsecurity from pg_class where oid = 'public.workspace_members'::regclass), 'RLS on workspace_members');
select ok((select relrowsecurity from pg_class where oid = 'public.workspace_invitations'::regclass), 'RLS on workspace_invitations');
select ok(not has_schema_privilege('anon', 'private', 'usage'), 'signed-out visitors cannot use the private schema');

-- ---------------------------------------------------------------------------
-- Signed-out visitors
-- ---------------------------------------------------------------------------
set local role anon;
select throws_ok('select * from public.workspaces', '42501', null, 'anon cannot read workspaces');
select throws_ok('select * from public.workspace_members', '42501', null, 'anon cannot read members');
select throws_ok($$select public.create_workspace('X', 'xyz-co')$$, '42501', null, 'anon cannot create workspaces');
reset role;

-- ---------------------------------------------------------------------------
-- Isolation: Alice (Acme owner) vs Bob's workspace
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000001', 'alice@example.test');

select results_eq('select slug::text from public.workspaces', $$values ('acme')$$, 'Alice sees only Acme');
select is(
  (select count(*)::int from public.workspace_members where workspace_id = '22222222-0000-0000-0000-000000000002'),
  0, 'Alice cannot see Bolt''s members');
select is(
  pg_temp.affected($q$update public.workspaces set name = 'Hacked' where id = '22222222-0000-0000-0000-000000000002'$q$),
  0, 'Alice cannot rename Bolt');
select is(
  pg_temp.affected($q$delete from public.workspace_members where workspace_id = '22222222-0000-0000-0000-000000000002'$q$),
  0, 'Alice cannot remove Bolt''s members');
select is(
  (select count(*)::int from public.get_workspace_members('22222222-0000-0000-0000-000000000002')),
  0, 'get_workspace_members returns nothing for another tenant');
select throws_ok(
  $$select public.create_invitation('22222222-0000-0000-0000-000000000002', 'x@example.test', 'agent')$$,
  '42501', null, 'Alice cannot invite people to Bolt');
select is(
  (select count(*)::int from public.profiles where id = 'b0000000-0000-0000-0000-000000000002'),
  0, 'Alice cannot see Bob''s profile');
select is(
  (select count(*)::int from public.profiles where id in (
     'c0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000004')),
  2, 'Alice can see her teammates'' profiles');
select results_eq(
  $$select email, role::text from public.get_workspace_members('11111111-0000-0000-0000-000000000001')$$,
  $$values ('alice@example.test', 'owner'), ('dana@example.test', 'admin'), ('carl@example.test', 'agent')$$,
  'the team list shows emails, owners first');
reset role;

-- Bob sees only Bolt; Erin sees nothing.
set local role authenticated;
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000002', 'bob@example.test');
select results_eq('select slug::text from public.workspaces', $$values ('bolt')$$, 'Bob sees only Bolt');
select is(
  pg_temp.affected($q$delete from public.workspaces where id = '11111111-0000-0000-0000-000000000001'$q$),
  0, 'Bob cannot delete Acme');
select pg_temp.sign_in('e0000000-0000-0000-0000-000000000005', 'erin@example.test');
select is((select count(*)::int from public.workspaces), 0, 'an outsider sees no workspaces');
select is((select count(*)::int from public.workspace_members), 0, 'an outsider sees no members');
reset role;

-- ---------------------------------------------------------------------------
-- create_workspace and slugs
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('e0000000-0000-0000-0000-000000000005', 'erin@example.test');
select is(public.is_workspace_slug_available('acme'), false, 'a taken slug is reported as taken');
select is(public.is_workspace_slug_available('erin-co'), true, 'a free slug is reported as free');
select is(
  (select (public.create_workspace('  Erin Co ', 'Erin-Co', 'Europe/Berlin')).slug::text),
  'erin-co', 'create_workspace trims the name and lowercases the slug');
select results_eq(
  $$select role::text from public.workspace_members where user_id = 'e0000000-0000-0000-0000-000000000005'$$,
  $$values ('owner')$$, 'the creator becomes the owner');
select throws_ok($$select public.create_workspace('Dup', 'acme')$$, '23505', null, 'slugs are unique');
select throws_ok($$select public.create_workspace('Bad', 'Bad Slug!')$$, '23514', null, 'slugs must be url-safe');
select throws_ok($$select public.create_workspace('Bad', 'settings')$$, '23514', null, 'reserved slugs are rejected');
select throws_ok($$select public.create_workspace('Bad', 'ab')$$, '23514', null, 'slugs need at least 3 characters');
select throws_ok($$select public.create_workspace('X', 'x-co')$$, '23514', null, 'names need at least 2 characters');
select throws_ok($$select public.create_workspace('Tz', 'tz-co', 'Mars/Olympus')$$, '22023', null, 'unknown time zones are rejected');
select throws_ok(
  $$insert into public.workspaces (name, slug) values ('Direct', 'direct-co')$$,
  '42501', null, 'workspaces cannot be inserted directly');
select throws_ok(
  $$insert into public.workspace_members (workspace_id, user_id, role)
    values ('11111111-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000005', 'owner')$$,
  '42501', null, 'nobody can add themselves to a workspace');
reset role;

-- ---------------------------------------------------------------------------
-- Roles inside Acme
-- ---------------------------------------------------------------------------
-- Carl (agent)
set local role authenticated;
select pg_temp.sign_in('c0000000-0000-0000-0000-000000000003', 'carl@example.test');
select is((select count(*)::int from public.workspace_members), 3, 'an agent sees the whole team');
select is(
  pg_temp.affected($q$update public.workspace_members set role = 'admin' where user_id = 'c0000000-0000-0000-0000-000000000003'$q$),
  0, 'an agent cannot promote themselves');
select is(
  pg_temp.affected($q$update public.workspaces set name = 'Renamed' where slug = 'acme'$q$),
  0, 'an agent cannot change workspace settings');
select throws_ok(
  $$select public.create_invitation('11111111-0000-0000-0000-000000000001', 'x@example.test', 'agent')$$,
  '42501', null, 'an agent cannot invite');
select is((select count(*)::int from public.workspace_invitations), 0, 'an agent cannot see invitations');
reset role;

-- Dana (admin)
set local role authenticated;
select pg_temp.sign_in('d0000000-0000-0000-0000-000000000004', 'dana@example.test');
select is(
  pg_temp.affected($q$update public.workspaces set name = 'Acme Inc' where slug = 'acme'$q$),
  1, 'an admin can change workspace settings');
select is(
  pg_temp.affected($q$update public.workspace_members set role = 'admin' where user_id = 'c0000000-0000-0000-0000-000000000003'$q$),
  1, 'an admin can promote an agent');
select is(
  pg_temp.affected($q$update public.workspace_members set role = 'agent' where user_id = 'a0000000-0000-0000-0000-000000000001'$q$),
  0, 'an admin cannot demote the owner');
select throws_ok(
  $$update public.workspace_members set role = 'owner' where user_id = 'c0000000-0000-0000-0000-000000000003'$$,
  '42501', null, 'nobody can grant owner by editing roles');
select is(
  pg_temp.affected($q$delete from public.workspace_members where user_id = 'a0000000-0000-0000-0000-000000000001'$q$),
  0, 'an admin cannot remove the owner');
select is(
  pg_temp.affected($q$delete from public.workspaces where slug = 'acme'$q$),
  0, 'an admin cannot delete the workspace');
select throws_ok(
  $$select public.create_invitation('11111111-0000-0000-0000-000000000001', 'x@example.test', 'owner')$$,
  '22023', null, 'invitations cannot grant owner');
select throws_ok(
  $$select public.create_invitation('11111111-0000-0000-0000-000000000001', 'carl@example.test', 'agent')$$,
  'P0001', null, 'existing members cannot be invited again');
select is(
  char_length(public.create_invitation('11111111-0000-0000-0000-000000000001', 'Erin@Example.test', 'agent')),
  64, 'an admin can invite; the token is 64 hex characters');
select throws_ok(
  'select token_hash from public.workspace_invitations',
  '42501', null, 'token hashes are never readable');
select results_eq(
  'select email::text, role::text from public.workspace_invitations where accepted_at is null and revoked_at is null',
  $$values ('erin@example.test', 'agent')$$, 'the invite is stored with a normalized email');
reset role;

-- ---------------------------------------------------------------------------
-- Owner guard
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000001', 'alice@example.test');
select throws_ok(
  $$delete from public.workspace_members where user_id = 'a0000000-0000-0000-0000-000000000001'
    and workspace_id = '11111111-0000-0000-0000-000000000001'$$,
  'P0001', null, 'the last owner cannot leave');
select throws_ok(
  $$update public.workspace_members set role = 'admin' where user_id = 'a0000000-0000-0000-0000-000000000001'
    and workspace_id = '11111111-0000-0000-0000-000000000001'$$,
  'P0001', null, 'the last owner cannot demote themselves');
reset role;

-- ---------------------------------------------------------------------------
-- Accepting an invitation (Erin, invited above by Dana)
-- ---------------------------------------------------------------------------
-- A fresh invite with a known token, created as the database owner.
update public.workspace_invitations set revoked_at = now()
where workspace_id = '11111111-0000-0000-0000-000000000001' and accepted_at is null and revoked_at is null;
insert into public.workspace_invitations (workspace_id, email, role, token_hash, invited_by) values
  ('11111111-0000-0000-0000-000000000001', 'erin@example.test', 'agent',
   encode(sha256(convert_to('good-token', 'UTF8')), 'hex'), 'd0000000-0000-0000-0000-000000000004'),
  ('11111111-0000-0000-0000-000000000001', 'old@example.test', 'agent',
   encode(sha256(convert_to('expired-token', 'UTF8')), 'hex'), 'd0000000-0000-0000-0000-000000000004');
update public.workspace_invitations set expires_at = now() - interval '1 day' where email = 'old@example.test';

set local role anon;
select results_eq(
  $$select workspace_name, inviter_name, status from public.get_invitation('good-token')$$,
  $$values ('Acme Inc', 'Dana', 'pending')$$,
  'a signed-out visitor with the link sees the workspace and inviter');
select is((select count(*)::int from public.get_invitation('wrong-token')), 0, 'an unknown token shows nothing');
select throws_ok($$select public.accept_invitation('good-token')$$, '42501', null, 'signed-out visitors cannot accept');
reset role;

set local role authenticated;
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000002', 'bob@example.test');
select throws_ok($$select public.accept_invitation('good-token')$$, 'P0001', 'This invitation is for a different email address.', 'the wrong account cannot accept');
select pg_temp.sign_in('e0000000-0000-0000-0000-000000000005', 'erin@example.test');
select throws_ok($$select public.accept_invitation('expired-token')$$, 'P0001', 'This invitation has expired.', 'expired invites cannot be accepted');
select throws_ok($$select public.accept_invitation('nope')$$, 'P0001', 'This invitation is no longer valid.', 'unknown tokens are rejected');
select is(public.accept_invitation('good-token'), 'acme', 'the invited user can accept and gets the slug');
select results_eq(
  $$select role::text from public.workspace_members
    where workspace_id = '11111111-0000-0000-0000-000000000001' and user_id = 'e0000000-0000-0000-0000-000000000005'$$,
  $$values ('agent')$$, 'accepting adds the invited role');
select throws_ok($$select public.accept_invitation('good-token')$$, 'P0001', 'This invitation was already used.', 'an invite works only once');
reset role;

-- ---------------------------------------------------------------------------
-- Transfer ownership, then leaving
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('d0000000-0000-0000-0000-000000000004', 'dana@example.test');
select throws_ok(
  $$select public.transfer_ownership('11111111-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004')$$,
  '42501', null, 'an admin cannot take ownership');
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000001', 'alice@example.test');
select throws_ok(
  $$select public.transfer_ownership('11111111-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000002')$$,
  'P0001', null, 'ownership can only go to a member');
select lives_ok(
  $$select public.transfer_ownership('11111111-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004')$$,
  'the owner can transfer ownership to a member');
select results_eq(
  $$select user_id::text, role::text from public.workspace_members
    where workspace_id = '11111111-0000-0000-0000-000000000001'
      and user_id in ('a0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004')
    order by user_id$$,
  $$values ('a0000000-0000-0000-0000-000000000001', 'admin'), ('d0000000-0000-0000-0000-000000000004', 'owner')$$,
  'the old owner becomes an admin');
select is(
  pg_temp.affected($q$delete from public.workspace_members where user_id = 'a0000000-0000-0000-0000-000000000001' and workspace_id = '11111111-0000-0000-0000-000000000001'$q$),
  1, 'a non-owner can leave');
reset role;

-- ---------------------------------------------------------------------------
-- Deleting a workspace
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000002', 'bob@example.test');
select is(
  pg_temp.affected($q$delete from public.workspaces where slug = 'bolt'$q$),
  1, 'the owner can delete their workspace (the owner guard allows it)');
reset role;
select is(
  (select count(*)::int from public.workspace_members where workspace_id = '22222222-0000-0000-0000-000000000002'),
  0, 'deleting a workspace removes its members');

select * from finish();

rollback;
