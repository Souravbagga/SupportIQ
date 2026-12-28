-- profiles: the signup trigger, Row Level Security and column privileges.
begin;

create extension if not exists pgtap with schema extensions;

select plan(21);

-- Structure
select has_table('public', 'profiles', 'profiles table exists');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'RLS is enabled on profiles'
);

-- Two users, as Supabase Auth would create them.
insert into auth.users (id, email, raw_user_meta_data, is_anonymous)
values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.test', '{"full_name": "  Alice Doe  "}', false),
  ('22222222-2222-2222-2222-222222222222', 'bob@example.test', '{}', false),
  ('33333333-3333-3333-3333-333333333333', null, '{}', true);

-- Trigger
select is(
  (select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Alice Doe',
  'signup creates a profile with the trimmed name'
);
select is(
  (select full_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  '',
  'signup without a name creates a profile with an empty name'
);
select is(
  (select count(*)::int from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  0,
  'anonymous users get no profile'
);

-- Signed-out visitors (anon role) can't read anything.
set local role anon;
select throws_ok(
  'select * from public.profiles',
  '42501',
  null,
  'anon cannot read profiles'
);
reset role;

-- Alice, signed in.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select results_eq(
  'select id::text from public.profiles',
  $$values ('11111111-1111-1111-1111-111111111111')$$,
  'a user sees only their own profile'
);

select lives_ok(
  $$update public.profiles set full_name = 'Alice D.' where id = '11111111-1111-1111-1111-111111111111'$$,
  'a user can update their own name'
);
select is(
  (select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Alice D.',
  'the name change is saved'
);

-- Updating Bob's row matches nothing because RLS hides it.
update public.profiles set full_name = 'Hacked' where id = '22222222-2222-2222-2222-222222222222';
reset role;
select is(
  (select full_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  '',
  'a user cannot change someone else''s profile'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);

select throws_ok(
  $$update public.profiles set created_at = now() - interval '1 year' where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  null,
  'a user cannot change created_at'
);
select throws_ok(
  $$update public.profiles set id = '22222222-2222-2222-2222-222222222222' where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  null,
  'a user cannot change their profile id'
);
select throws_ok(
  $$insert into public.profiles (id) values ('44444444-4444-4444-4444-444444444444')$$,
  '42501',
  null,
  'a user cannot insert profiles'
);
select throws_ok(
  $$delete from public.profiles where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  null,
  'a user cannot delete profiles'
);
select throws_ok(
  $$update public.profiles set full_name = repeat('a', 101) where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514',
  null,
  'names longer than 100 characters are rejected'
);
reset role;

-- Internal functions are out of the API's reach. (The private schema isn't
-- served by the API at all; signed-in users only get USAGE for RLS helpers.)
select ok(
  not has_schema_privilege('anon', 'private', 'usage'),
  'signed-out visitors cannot use the private schema'
);
select ok(
  not has_function_privilege('anon', 'private.handle_new_user()', 'execute')
    and not has_function_privilege('authenticated', 'private.handle_new_user()', 'execute'),
  'API roles cannot execute handle_new_user'
);
select ok(
  not has_function_privilege('anon', 'private.set_updated_at()', 'execute')
    and not has_function_privilege('authenticated', 'private.set_updated_at()', 'execute'),
  'API roles cannot execute set_updated_at'
);

-- avatar_url: not writable by users yet, and https only even for the server.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}', true);
select throws_ok(
  $$update public.profiles set avatar_url = 'https://example.com/a.png' where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501',
  null,
  'a user cannot set avatar_url yet'
);
reset role;
select throws_ok(
  $$update public.profiles set avatar_url = 'javascript:alert(1)' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514',
  null,
  'avatar_url must be an https URL'
);

-- updated_at moves forward on change.
select ok(
  (select updated_at >= created_at from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'updated_at is maintained'
);

select * from finish();

rollback;
