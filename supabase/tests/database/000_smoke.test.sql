-- Proves the pgTAP harness works. Real RLS tests start in Module 1.3.
begin;

create extension if not exists pgtap with schema extensions;

select plan(2);

select has_schema('public', 'public schema exists');
select has_schema('auth', 'auth schema exists');

select * from finish();

rollback;
