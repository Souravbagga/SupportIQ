-- Module 2.1 support data model: tenant isolation, roles, history, numbering,
-- optimistic locking, attachments and cascades. Users:
--   alice  owner of Acme      bob    owner of Bolt (another tenant)
--   dana   admin in Acme      carl   agent in Acme
--   vera   anonymous widget visitor (no workspace)
begin;

create extension if not exists pgtap with schema extensions;

select plan(77);

-- ---------------------------------------------------------------------------
-- Fixtures (as the database owner)
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data, is_anonymous, email_confirmed_at) values
  ('a0000000-0000-0000-0000-000000000001', 'alice@example.test', '{"full_name": "Alice"}', false, now()),
  ('b0000000-0000-0000-0000-000000000002', 'bob@example.test', '{"full_name": "Bob"}', false, now()),
  ('c0000000-0000-0000-0000-000000000003', 'carl@example.test', '{"full_name": "Carl"}', false, now()),
  ('d0000000-0000-0000-0000-000000000004', 'dana@example.test', '{"full_name": "Dana"}', false, now());
insert into auth.users (id, is_anonymous) values ('f0000000-0000-0000-0000-00000000000f', true);

insert into public.workspaces (id, name, slug) values
  ('11111111-0000-0000-0000-000000000001', 'Acme', 'acme'),
  ('22222222-0000-0000-0000-000000000002', 'Bolt', 'bolt');

insert into public.workspace_members (workspace_id, user_id, role) values
  ('11111111-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'owner'),
  ('11111111-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004', 'admin'),
  ('11111111-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'agent'),
  ('22222222-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'owner');

create function pg_temp.sign_in(uid uuid, email text) returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', uid, 'email', email, 'role', 'authenticated', 'is_anonymous', false)::text,
    true);
$$;
create function pg_temp.sign_in_visitor() returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', 'f0000000-0000-0000-0000-00000000000f', 'role', 'authenticated', 'is_anonymous', true)::text,
    true);
$$;
create function pg_temp.affected(statement text) returns int language plpgsql as $$
declare
  n int;
begin
  execute statement;
  get diagnostics n = row_count;
  return n;
end;
$$;
grant execute on function pg_temp.sign_in(uuid, text), pg_temp.sign_in_visitor(), pg_temp.affected(text) to authenticated;

-- Ids created during the test, by name.
create temp table ids (k text primary key, v uuid);
grant select, insert on ids to authenticated;
create function pg_temp.id(name text) returns uuid language sql as $$ select v from ids where k = name $$;
grant execute on function pg_temp.id(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Structure and defaults
-- ---------------------------------------------------------------------------
select is(
  (select count(*) from pg_class where relrowsecurity and oid = any (array[
    'public.customers', 'public.conversations', 'public.ticket_categories', 'public.tickets',
    'public.messages', 'public.ticket_events', 'public.tags', 'public.ticket_tags',
    'public.customer_tags', 'public.attachments', 'public.sla_policies',
    'public.notifications', 'public.widget_settings'
  ]::regclass[])),
  13::bigint, 'RLS is on for all 13 support tables');
select ok(not has_table_privilege('anon', 'public.tickets', 'select'), 'signed-out visitors cannot read tickets');
select ok(not has_table_privilege('anon', 'public.customers', 'select'), 'signed-out visitors cannot read customers');
select is((select count(*) from public.sla_policies where workspace_id = '11111111-0000-0000-0000-000000000001'),
  4::bigint, 'a new workspace gets one SLA rule per priority');
select is((select first_response_minutes from public.sla_policies
           where workspace_id = '11111111-0000-0000-0000-000000000001' and priority = 'urgent'),
  30, 'urgent tickets default to a 30-minute first response');
select is((select enabled from public.widget_settings where workspace_id = '11111111-0000-0000-0000-000000000001'),
  false, 'a new workspace gets widget settings, switched off');

-- ---------------------------------------------------------------------------
-- create_ticket
-- ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000001', 'alice@example.test');

insert into ids select 'acme_t1', ticket_id from public.create_ticket(
  '11111111-0000-0000-0000-000000000001', 'Order arrived damaged', 'The box was crushed.',
  p_customer_name => 'Pat', p_customer_email => 'Pat@Customer.test', p_priority => 'high');
select is((select number from public.tickets where id = pg_temp.id('acme_t1')), 1, 'the first ticket is #1');
select is((select priority from public.tickets where id = pg_temp.id('acme_t1')), 'high'::public.ticket_priority, 'priority is saved');

insert into ids select 'acme_t2', ticket_id from public.create_ticket(
  '11111111-0000-0000-0000-000000000001', 'Where is my refund?', 'Still waiting.',
  p_customer_email => 'pat@customer.test');
select is((select number from public.tickets where id = pg_temp.id('acme_t2')), 2, 'the next ticket is #2');
select is((select count(*) from public.customers where email = 'pat@customer.test'), 1::bigint,
  'the same email (any case) reuses the customer');
insert into ids select 'pat', id from public.customers where email = 'pat@customer.test';
select is((select name from public.customers where id = pg_temp.id('pat')), 'Pat', 'the customer keeps their name');

select is((select count(*) from public.messages m join public.tickets t on t.conversation_id = m.conversation_id
           where t.id = pg_temp.id('acme_t1') and m.type = 'customer'),
  1::bigint, 'the first message is saved as the customer''s');
select is((select author_user_id from public.messages m join public.tickets t on t.conversation_id = m.conversation_id
           where t.id = pg_temp.id('acme_t1')),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'the agent who logged it is recorded');
select is((select kind from public.ticket_events where ticket_id = pg_temp.id('acme_t1')),
  'created', 'creating a ticket writes a history entry');
select is((select created_by from public.tickets where id = pg_temp.id('acme_t1')),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'the ticket records who created it');

select throws_ok($$select * from public.create_ticket('11111111-0000-0000-0000-000000000001', 'No customer', 'Hi')$$,
  'P0001', 'Choose a customer, or give a name or email.', 'a ticket needs a customer');
select throws_ok($$select * from public.create_ticket('22222222-0000-0000-0000-000000000002', 'Sneaky', 'Hi', p_customer_name => 'X')$$,
  '42501', null, 'nobody can create tickets in another workspace');
select throws_ok($$select * from public.create_ticket('11111111-0000-0000-0000-000000000001', 'Wrong', 'Hi',
                    p_customer_name => 'X', p_assignee_id => 'b0000000-0000-0000-0000-000000000002')$$,
  '23503', null, 'a ticket can''t be assigned to someone outside the workspace');

select pg_temp.sign_in('b0000000-0000-0000-0000-000000000002', 'bob@example.test');
insert into ids select 'bolt_t1', ticket_id from public.create_ticket(
  '22222222-0000-0000-0000-000000000002', 'Bolt question', 'Hello', p_customer_email => 'pat@customer.test');
select is((select number from public.tickets where id = pg_temp.id('bolt_t1')), 1, 'numbers are counted per workspace');
select is((select count(*) from public.customers), 1::bigint,
  'the same email in another workspace is a separate customer, and Bob sees only his');

-- ---------------------------------------------------------------------------
-- Tenant isolation
-- ---------------------------------------------------------------------------
select is((select count(*) from public.tickets), 1::bigint, 'Bob sees only Bolt''s tickets');
select is((select count(*) from public.messages), 1::bigint, 'Bob sees only Bolt''s messages');
select is((select count(*) from public.ticket_events), 1::bigint, 'Bob sees only Bolt''s ticket history');
select is((select count(*) from public.conversations), 1::bigint, 'Bob sees only Bolt''s conversations');
select is(pg_temp.affected($$update public.tickets set status = 'closed' where workspace_id = '11111111-0000-0000-0000-000000000001'$$),
  0, 'Bob cannot change Acme''s tickets');

select pg_temp.sign_in_visitor();
select is((select count(*) from public.tickets), 0::bigint, 'a widget visitor sees no tickets');
select is((select count(*) from public.customers), 0::bigint, 'a widget visitor sees no customers');
select throws_ok($$select * from public.create_ticket('11111111-0000-0000-0000-000000000001', 'Hi', 'Hi', p_customer_name => 'V')$$,
  '42501', null, 'a widget visitor cannot use create_ticket');

-- ---------------------------------------------------------------------------
-- Agents work tickets
-- ---------------------------------------------------------------------------
select pg_temp.sign_in('c0000000-0000-0000-0000-000000000003', 'carl@example.test');
select is((select count(*) from public.tickets), 2::bigint, 'an agent sees all of the workspace''s tickets');

insert into ids select 'acme_c1', conversation_id from public.tickets where id = pg_temp.id('acme_t1');
select lives_ok($$insert into public.messages (workspace_id, conversation_id, type, body)
                  values ('11111111-0000-0000-0000-000000000001', pg_temp.id('acme_c1'), 'agent', 'Sorry! Sending a new one.')$$,
  'an agent can reply');
select isnt((select first_response_at from public.tickets where id = pg_temp.id('acme_t1')), null,
  'the first reply sets the first response time');
select is((select version from public.tickets where id = pg_temp.id('acme_t1')), 1,
  'a reply doesn''t count as an edit (no false "someone changed it")');
select is((select author_user_id from public.messages where body = 'Sorry! Sending a new one.'),
  'c0000000-0000-0000-0000-000000000003'::uuid, 'the reply''s author is the agent');
select lives_ok($$insert into public.messages (workspace_id, conversation_id, type, body)
                  values ('11111111-0000-0000-0000-000000000001', pg_temp.id('acme_c1'), 'internal_note', 'VIP customer')$$,
  'an agent can add an internal note');
select throws_ok($$insert into public.messages (workspace_id, conversation_id, type, body)
                   values ('11111111-0000-0000-0000-000000000001', pg_temp.id('acme_c1'), 'customer', 'Fake')$$,
  '42501', null, 'an agent cannot post as the customer');
select throws_ok($$insert into public.messages (workspace_id, conversation_id, type, body, author_user_id)
                   values ('11111111-0000-0000-0000-000000000001', pg_temp.id('acme_c1'), 'agent', 'x', 'd0000000-0000-0000-0000-000000000004')$$,
  '42501', null, 'an agent cannot choose the author');
select throws_ok($$insert into public.messages (workspace_id, conversation_id, type, body)
                   select '22222222-0000-0000-0000-000000000002', conversation_id, 'agent', 'x' from public.tickets limit 1$$,
  '42501', null, 'an agent cannot post into another workspace');
select throws_ok($$update public.messages set body = 'edited'$$, '42501', null, 'messages cannot be edited');
select throws_ok($$delete from public.messages$$, '42501', null, 'messages cannot be deleted');

-- Status changes, history and versions.
select is(pg_temp.affected($$update public.tickets set status = 'resolved' where id = pg_temp.id('acme_t1') and version = 1$$),
  1, 'an agent can resolve a ticket');
select isnt((select resolved_at from public.tickets where id = pg_temp.id('acme_t1')), null, 'resolving sets resolved_at');
select is((select version from public.tickets where id = pg_temp.id('acme_t1')), 2, 'each update bumps the version');
select is(pg_temp.affected($$update public.tickets set priority = 'low' where id = pg_temp.id('acme_t1') and version = 1$$),
  0, 'an update based on an old version changes nothing (no silent overwrite)');
select is((select array_agg(from_value || '>' || to_value) from public.ticket_events
           where ticket_id = pg_temp.id('acme_t1') and kind = 'status'),
  array['open>resolved'], 'the status change is in the history');
select is((select actor_user_id from public.ticket_events where ticket_id = pg_temp.id('acme_t1') and kind = 'status'),
  'c0000000-0000-0000-0000-000000000003'::uuid, 'the history says who changed it');
update public.tickets set status = 'open' where id = pg_temp.id('acme_t1');
select is((select resolved_at from public.tickets where id = pg_temp.id('acme_t1')), null, 'reopening clears resolved_at');

select lives_ok($$update public.tickets set assignee_id = 'd0000000-0000-0000-0000-000000000004' where id = pg_temp.id('acme_t1')$$,
  'an agent can assign a teammate');
select throws_ok($$update public.tickets set assignee_id = 'b0000000-0000-0000-0000-000000000002' where id = pg_temp.id('acme_t1')$$,
  '23503', null, 'tickets cannot be assigned outside the workspace');
select throws_ok($$update public.tickets set number = 99 where id = pg_temp.id('acme_t1')$$,
  '42501', null, 'ticket numbers cannot be changed');
select throws_ok($$update public.tickets set csat_score = 5 where id = pg_temp.id('acme_t1')$$,
  '42501', null, 'agents cannot set the customer''s rating');
select is(pg_temp.affected($$delete from public.tickets where id = pg_temp.id('acme_t2')$$),
  0, 'agents cannot delete tickets');
select throws_ok($$insert into public.ticket_events (workspace_id, ticket_id, kind) values ('11111111-0000-0000-0000-000000000001', pg_temp.id('acme_t1'), 'created')$$,
  '42501', null, 'nobody writes history by hand');
select throws_ok($$select * from private.ticket_counters$$, '42501', null, 'the ticket counter is private');

-- Tags.
with t as (
  insert into public.tags (workspace_id, name) values ('11111111-0000-0000-0000-000000000001', 'VIP') returning id
)
insert into ids select 'tag_vip', id from t;
select lives_ok($$insert into public.ticket_tags (workspace_id, ticket_id, tag_id)
                  values ('11111111-0000-0000-0000-000000000001', pg_temp.id('acme_t1'), pg_temp.id('tag_vip'))$$,
  'an agent can tag a ticket');
select is((select to_value from public.ticket_events where ticket_id = pg_temp.id('acme_t1') and kind = 'tag_added'),
  pg_temp.id('tag_vip')::text, 'tagging is in the history');
select throws_ok($$insert into public.ticket_tags (workspace_id, ticket_id, tag_id)
                   values ('11111111-0000-0000-0000-000000000001', pg_temp.id('bolt_t1'), pg_temp.id('tag_vip'))$$,
  '23503', null, 'a tag cannot be put on another workspace''s ticket');
select throws_ok($$insert into public.tags (workspace_id, name) values ('11111111-0000-0000-0000-000000000001', 'vip')$$,
  '23505', null, 'tag names are unique per workspace, ignoring case');
select is(pg_temp.affected($$delete from public.tags where id = pg_temp.id('tag_vip')$$), 0, 'agents cannot delete tags');

-- Settings that only owners and admins change.
select throws_ok($$insert into public.ticket_categories (workspace_id, name) values ('11111111-0000-0000-0000-000000000001', 'Billing')$$,
  '42501', null, 'agents cannot add categories');
select is(pg_temp.affected($$update public.sla_policies set first_response_minutes = 5$$), 0, 'agents cannot change SLA rules');
select is(pg_temp.affected($$update public.widget_settings set enabled = true$$), 0, 'agents cannot change the widget');

-- Customers.
select lives_ok($$insert into public.customers (workspace_id, name, email) values ('11111111-0000-0000-0000-000000000001', 'Quinn', 'quinn@customer.test')$$,
  'an agent can add a customer');
select throws_ok($$insert into public.customers (workspace_id, name, email) values ('11111111-0000-0000-0000-000000000001', 'Q2', 'QUINN@customer.test')$$,
  '23505', null, 'customer emails are unique per workspace, ignoring case');
select is(pg_temp.affected($$delete from public.customers where email = 'quinn@customer.test'$$), 0, 'agents cannot delete customers');

-- ---------------------------------------------------------------------------
-- Owners and admins
-- ---------------------------------------------------------------------------
select pg_temp.sign_in('d0000000-0000-0000-0000-000000000004', 'dana@example.test');
select lives_ok($$insert into public.ticket_categories (workspace_id, name) values ('11111111-0000-0000-0000-000000000001', 'Billing')$$,
  'an admin can add a category');
select is(pg_temp.affected($$update public.sla_policies set first_response_minutes = 15 where priority = 'urgent'$$),
  1, 'an admin can change an SLA rule');
select is(pg_temp.affected($$delete from public.customers where email = 'quinn@customer.test'$$), 1, 'an admin can delete a customer');

-- ---------------------------------------------------------------------------
-- Notifications: only your own
-- ---------------------------------------------------------------------------
reset role;
insert into public.notifications (workspace_id, user_id, kind, ticket_id) values
  ('11111111-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000003', 'ticket_assigned', pg_temp.id('acme_t1')),
  ('11111111-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000004', 'ticket_assigned', pg_temp.id('acme_t1'));
set local role authenticated;
select pg_temp.sign_in('c0000000-0000-0000-0000-000000000003', 'carl@example.test');
select is((select count(*) from public.notifications), 1::bigint, 'people see only their own notifications');
select is(pg_temp.affected($$update public.notifications set read_at = now()$$), 1, 'and can mark only their own as read');

-- ---------------------------------------------------------------------------
-- Attachments
-- ---------------------------------------------------------------------------
insert into ids select 'note', id from public.messages where body = 'VIP customer';
select throws_ok($$insert into public.attachments (workspace_id, message_id, storage_path, file_name, content_type, size_bytes)
                   values ('11111111-0000-0000-0000-000000000001', pg_temp.id('note'), 'elsewhere/file.png', 'file.png', 'image/png', 10)$$,
  '23514', null, 'an attachment must live in its workspace''s folder');
select lives_ok($$insert into storage.objects (bucket_id, name)
                  values ('attachments', '11111111-0000-0000-0000-000000000001/' || pg_temp.id('note') || '/file.png')$$,
  'a member can upload into their workspace''s folder');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('attachments', '22222222-0000-0000-0000-000000000002/x/file.png')$$,
  '42501', null, 'nobody can upload into another workspace''s folder');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('attachments', 'not-a-workspace/file.png')$$,
  '42501', null, 'a malformed path is refused');
select pg_temp.sign_in('b0000000-0000-0000-0000-000000000002', 'bob@example.test');
select is((select count(*) from storage.objects where bucket_id = 'attachments'), 0::bigint,
  'other workspaces cannot see the file');

-- ---------------------------------------------------------------------------
-- Removing a member and deleting the workspace
-- ---------------------------------------------------------------------------
select pg_temp.sign_in('a0000000-0000-0000-0000-000000000001', 'alice@example.test');
delete from public.workspace_members where user_id = 'd0000000-0000-0000-0000-000000000004';
select is((select assignee_id from public.tickets where id = pg_temp.id('acme_t1')), null,
  'removing a member unassigns their tickets');
select lives_ok($$delete from public.workspaces where id = '11111111-0000-0000-0000-000000000001'$$,
  'the owner can delete the workspace with all its support data');
reset role;
select is((select count(*) from public.tickets where workspace_id = '11111111-0000-0000-0000-000000000001'), 0::bigint,
  'its tickets are gone');

select * from finish();
rollback;
