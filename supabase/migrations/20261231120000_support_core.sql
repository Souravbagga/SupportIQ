-- Module 2.1: the support data model (D-001), used by all of Phase 2.
--
-- Tables: customers, conversations, tickets, messages, ticket_events, tags,
-- ticket_tags, customer_tags, ticket_categories, attachments, sla_policies,
-- notifications, widget_settings. Plus the private ticket number counter and
-- the private "attachments" storage bucket.
--
-- Tenant isolation (docs/ARCHITECTURE.md §4):
--   * Every table has workspace_id and RLS. Workspace members see everything in
--     their workspace (a shared inbox); nobody else sees anything. Widget
--     visitors (anonymous users) get no table access here: the widget will use
--     dedicated functions (Module 2.4).
--   * Links between tables include workspace_id (composite foreign keys), so a
--     row in one workspace can never point to a row in another.
--   * Ticket history (ticket_events) is written by triggers, so it can't be
--     skipped or faked from the app.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.ticket_status as enum ('open', 'in_progress', 'pending_customer', 'resolved', 'closed');
create type public.ticket_priority as enum ('low', 'normal', 'high', 'urgent');
create type public.message_type as enum ('customer', 'agent', 'ai', 'internal_note', 'system');
create type public.conversation_channel as enum ('widget', 'manual');

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text check (char_length(btrim(name)) between 1 and 120),
  email extensions.citext check (char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+$'),
  phone text check (char_length(phone) <= 40),
  notes text check (char_length(notes) <= 5000),
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id)
);

create unique index customers_workspace_email_idx on public.customers (workspace_id, email) where email is not null;
create index customers_workspace_created_idx on public.customers (workspace_id, created_at desc);

comment on table public.customers is 'A person who contacts a workspace. Email is unique per workspace when present.';

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  customer_id uuid not null,
  channel public.conversation_channel not null,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, customer_id) references public.customers (workspace_id, id) on delete cascade
);

create index conversations_customer_idx on public.conversations (workspace_id, customer_id);

comment on table public.conversations is 'A message thread with one customer, from any channel (D-001).';

create table public.ticket_categories (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 50),
  created_at timestamptz not null default now(),
  unique (workspace_id, id)
);

create unique index ticket_categories_name_idx on public.ticket_categories (workspace_id, lower(name));

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  conversation_id uuid not null unique,
  number integer not null check (number > 0),
  subject text not null check (char_length(btrim(subject)) between 1 and 200),
  status public.ticket_status not null default 'open',
  priority public.ticket_priority not null default 'normal',
  category_id uuid,
  assignee_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  -- Deadlines are filled by the SLA module (2.6).
  first_response_due_at timestamptz,
  resolution_due_at timestamptz,
  first_response_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  -- Customer satisfaction, given by the customer after resolution (2.4).
  csat_score smallint check (csat_score between 1 and 5),
  csat_comment text check (char_length(csat_comment) <= 1000),
  csat_at timestamptz,
  -- Bumped on every update; the app updates "where version = what I saw" so
  -- two agents can't silently overwrite each other.
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, id),
  unique (workspace_id, number),
  foreign key (workspace_id, conversation_id) references public.conversations (workspace_id, id) on delete cascade,
  foreign key (workspace_id, category_id) references public.ticket_categories (workspace_id, id) on delete set null (category_id),
  -- Removing a member from the workspace unassigns their tickets.
  foreign key (workspace_id, assignee_id) references public.workspace_members (workspace_id, user_id) on delete set null (assignee_id)
);

create index tickets_inbox_idx on public.tickets (workspace_id, status, created_at desc);
create index tickets_assignee_idx on public.tickets (workspace_id, assignee_id);
create index tickets_subject_search_idx on public.tickets using gin (to_tsvector('simple', subject));

comment on table public.tickets is 'The work item for a conversation (1:1, D-001). Created only by create_ticket().';

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  conversation_id uuid not null,
  type public.message_type not null,
  -- The agent who wrote it (or logged it, for a customer message entered by hand).
  author_user_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 10000),
  search tsvector generated always as (to_tsvector('simple', body)) stored,
  created_at timestamptz not null default now(),
  unique (workspace_id, id),
  foreign key (workspace_id, conversation_id) references public.conversations (workspace_id, id) on delete cascade
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_search_idx on public.messages using gin (search);

comment on table public.messages is 'Every message in a conversation. internal_note is never shown to customers. Rows are never edited.';

create table public.ticket_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  ticket_id uuid not null,
  actor_user_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in (
    'created', 'status', 'priority', 'category', 'assignee', 'subject', 'tag_added', 'tag_removed'
  )),
  from_value text,
  to_value text,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, ticket_id) references public.tickets (workspace_id, id) on delete cascade
);

create index ticket_events_ticket_idx on public.ticket_events (ticket_id, created_at);

comment on table public.ticket_events is 'Ticket history for the timeline and audit. Written only by triggers.';

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  color text check (color ~ '^#[0-9a-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (workspace_id, id)
);

create unique index tags_name_idx on public.tags (workspace_id, lower(name));

create table public.ticket_tags (
  workspace_id uuid not null,
  ticket_id uuid not null,
  tag_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (ticket_id, tag_id),
  foreign key (workspace_id, ticket_id) references public.tickets (workspace_id, id) on delete cascade,
  foreign key (workspace_id, tag_id) references public.tags (workspace_id, id) on delete cascade
);

create index ticket_tags_tag_idx on public.ticket_tags (workspace_id, tag_id);

create table public.customer_tags (
  workspace_id uuid not null,
  customer_id uuid not null,
  tag_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (customer_id, tag_id),
  foreign key (workspace_id, customer_id) references public.customers (workspace_id, id) on delete cascade,
  foreign key (workspace_id, tag_id) references public.tags (workspace_id, id) on delete cascade
);

create index customer_tags_tag_idx on public.customer_tags (workspace_id, tag_id);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  message_id uuid not null,
  -- Path inside the "attachments" bucket: <workspace_id>/<message_id>/<file>.
  storage_path text not null unique,
  file_name text not null check (char_length(file_name) between 1 and 200),
  content_type text not null check (char_length(content_type) <= 100),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, message_id) references public.messages (workspace_id, id) on delete cascade,
  check (storage_path like workspace_id::text || '/' || message_id::text || '/%')
);

create index attachments_message_idx on public.attachments (message_id);

create table public.sla_policies (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  priority public.ticket_priority not null,
  first_response_minutes integer not null check (first_response_minutes between 1 and 43200),
  resolution_minutes integer check (resolution_minutes between 1 and 129600),
  updated_at timestamptz not null default now(),
  primary key (workspace_id, priority)
);

comment on table public.sla_policies is 'Deadline rule per priority, in business-hours minutes. One row per priority, created with the workspace.';

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null,
  kind text not null check (kind in (
    'ticket_created', 'ticket_assigned', 'customer_replied', 'sla_warning', 'sla_breached'
  )),
  ticket_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (workspace_id, user_id) references public.workspace_members (workspace_id, user_id) on delete cascade,
  foreign key (workspace_id, ticket_id) references public.tickets (workspace_id, id) on delete cascade
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

comment on table public.notifications is 'In-app notifications. Created by the system (2.5, 2.6); users only read and mark them read.';

create table public.widget_settings (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  enabled boolean not null default false,
  -- Websites allowed to show the widget, e.g. https://shop.example.com.
  allowed_origins text[] not null default '{}' check (
    cardinality(allowed_origins) <= 20
    and array_to_string(allowed_origins, ' ') !~ '[^ -~]'
  ),
  greeting text not null default 'Hi! How can we help?' check (char_length(btrim(greeting)) between 1 and 200),
  updated_at timestamptz not null default now()
);

-- Ticket numbers (#1, #2, …) per workspace. Private: only create_ticket() uses it.
create table private.ticket_counters (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  last_number integer not null default 0
);

revoke all on private.ticket_counters from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Defaults for every workspace: SLA rules and widget settings
-- ---------------------------------------------------------------------------

create function private.create_workspace_defaults()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.sla_policies (workspace_id, priority, first_response_minutes, resolution_minutes) values
    (new.id, 'urgent', 30, 240),
    (new.id, 'high', 60, 480),
    (new.id, 'normal', 240, 1440),
    (new.id, 'low', 480, 2880);
  insert into public.widget_settings (workspace_id) values (new.id);
  return null;
end;
$$;

create trigger workspaces_create_defaults
  after insert on public.workspaces
  for each row execute function private.create_workspace_defaults();

-- Workspaces created before this migration get the same defaults.
insert into public.sla_policies (workspace_id, priority, first_response_minutes, resolution_minutes)
select w.id, p.priority, p.first_minutes, p.resolution_minutes
from public.workspaces w
cross join (values
  ('urgent'::public.ticket_priority, 30, 240),
  ('high'::public.ticket_priority, 60, 480),
  ('normal'::public.ticket_priority, 240, 1440),
  ('low'::public.ticket_priority, 480, 2880)
) as p (priority, first_minutes, resolution_minutes)
on conflict do nothing;

insert into public.widget_settings (workspace_id)
select id from public.workspaces
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function private.set_updated_at();

create trigger sla_policies_set_updated_at
  before update on public.sla_policies
  for each row execute function private.set_updated_at();

create trigger widget_settings_set_updated_at
  before update on public.widget_settings
  for each row execute function private.set_updated_at();

-- Keeps ticket bookkeeping right whatever the app sends: timestamps for
-- resolved and closed (cleared again on reopen), and the version. The version
-- moves only when a person changes what agents edit, so automatic bookkeeping
-- (like first_response_at after a reply) never makes a teammate's save fail.
create function private.tickets_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if (new.subject, new.status, new.priority, new.category_id, new.assignee_id)
     is distinct from (old.subject, old.status, old.priority, old.category_id, old.assignee_id) then
    new.version := old.version + 1;
  else
    new.version := old.version;
  end if;
  if new.status is distinct from old.status then
    if new.status = 'resolved' then
      new.resolved_at := now();
    elsif new.status = 'closed' then
      new.closed_at := now();
      new.resolved_at := coalesce(new.resolved_at, now());
    else
      new.resolved_at := null;
      new.closed_at := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger tickets_before_update
  before update on public.tickets
  for each row execute function private.tickets_before_update();

-- History rows for every tracked change. SECURITY DEFINER: agents can't write
-- ticket_events themselves.
create function private.tickets_record_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := (select auth.uid());
begin
  -- Nothing to record while the whole workspace is being deleted.
  if not exists (select 1 from public.workspaces w where w.id = new.workspace_id) then
    return null;
  end if;
  if tg_op = 'INSERT' then
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, to_value)
    values (new.workspace_id, new.id, actor, 'created', new.status::text);
    return null;
  end if;

  if new.status is distinct from old.status then
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, from_value, to_value)
    values (new.workspace_id, new.id, actor, 'status', old.status::text, new.status::text);
  end if;
  if new.priority is distinct from old.priority then
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, from_value, to_value)
    values (new.workspace_id, new.id, actor, 'priority', old.priority::text, new.priority::text);
  end if;
  if new.category_id is distinct from old.category_id then
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, from_value, to_value)
    values (new.workspace_id, new.id, actor, 'category', old.category_id::text, new.category_id::text);
  end if;
  if new.assignee_id is distinct from old.assignee_id then
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, from_value, to_value)
    values (new.workspace_id, new.id, actor, 'assignee', old.assignee_id::text, new.assignee_id::text);
  end if;
  if new.subject is distinct from old.subject then
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, from_value, to_value)
    values (new.workspace_id, new.id, actor, 'subject', old.subject, new.subject);
  end if;
  return null;
end;
$$;

create trigger tickets_record_history
  after insert or update on public.tickets
  for each row execute function private.tickets_record_history();

create function private.ticket_tags_record_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, to_value)
    values (new.workspace_id, new.ticket_id, (select auth.uid()), 'tag_added', new.tag_id::text);
  elsif exists (select 1 from public.tickets t where t.id = old.ticket_id)
    and exists (select 1 from public.workspaces w where w.id = old.workspace_id) then
    -- Skipped when the ticket or the whole workspace is being deleted.
    insert into public.ticket_events (workspace_id, ticket_id, actor_user_id, kind, from_value)
    values (old.workspace_id, old.ticket_id, (select auth.uid()), 'tag_removed', old.tag_id::text);
  end if;
  return null;
end;
$$;

create trigger ticket_tags_record_history
  after insert or delete on public.ticket_tags
  for each row execute function private.ticket_tags_record_history();

-- A new message: the author is always the caller (or nobody, for a widget
-- visitor, who has no profile), the conversation's "last message" time moves,
-- and an agent's first reply sets first_response_at.
create function private.messages_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.author_user_id := (select p.id from public.profiles p where p.id = (select auth.uid()));
  new.created_at := now();
  return new;
end;
$$;

create trigger messages_before_insert
  before insert on public.messages
  for each row execute function private.messages_before_insert();

create function private.messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id and last_message_at < new.created_at;

  if new.type = 'agent' then
    update public.tickets
    set first_response_at = new.created_at
    where conversation_id = new.conversation_id and first_response_at is null;
  end if;
  return null;
end;
$$;

create trigger messages_after_insert
  after insert on public.messages
  for each row execute function private.messages_after_insert();

-- The uploader is always the caller (or nobody, for a widget visitor).
create function private.attachments_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.uploaded_by := (select p.id from public.profiles p where p.id = (select auth.uid()));
  return new;
end;
$$;

create trigger attachments_before_insert
  before insert on public.attachments
  for each row execute function private.attachments_before_insert();

revoke execute on function private.create_workspace_defaults() from public, anon, authenticated;
revoke execute on function private.tickets_before_update() from public, anon, authenticated;
revoke execute on function private.tickets_record_history() from public, anon, authenticated;
revoke execute on function private.ticket_tags_record_history() from public, anon, authenticated;
revoke execute on function private.messages_before_insert() from public, anon, authenticated;
revoke execute on function private.messages_after_insert() from public, anon, authenticated;
revoke execute on function private.attachments_before_insert() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.customers enable row level security;
alter table public.conversations enable row level security;
alter table public.ticket_categories enable row level security;
alter table public.tickets enable row level security;
alter table public.messages enable row level security;
alter table public.ticket_events enable row level security;
alter table public.tags enable row level security;
alter table public.ticket_tags enable row level security;
alter table public.customer_tags enable row level security;
alter table public.attachments enable row level security;
alter table public.sla_policies enable row level security;
alter table public.notifications enable row level security;
alter table public.widget_settings enable row level security;

-- customers: the whole team works with them; only owners and admins delete
-- (deleting a customer deletes their conversations and tickets).
create policy "Members can read customers"
  on public.customers for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can add customers"
  on public.customers for insert to authenticated
  with check (private.is_workspace_member(workspace_id));
create policy "Members can edit customers"
  on public.customers for update to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));
create policy "Owners and admins can delete customers"
  on public.customers for delete to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- conversations: created by create_ticket() (and the widget, 2.4).
create policy "Members can read conversations"
  on public.conversations for select to authenticated
  using (private.is_workspace_member(workspace_id));

-- ticket_categories: everyone reads, owners and admins manage the list.
create policy "Members can read categories"
  on public.ticket_categories for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Owners and admins can add categories"
  on public.ticket_categories for insert to authenticated
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));
create policy "Owners and admins can rename categories"
  on public.ticket_categories for update to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]))
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));
create policy "Owners and admins can delete categories"
  on public.ticket_categories for delete to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- tickets: any member works any ticket (shared inbox); only owners and admins delete.
create policy "Members can read tickets"
  on public.tickets for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can update tickets"
  on public.tickets for update to authenticated
  using (private.is_workspace_member(workspace_id))
  with check (private.is_workspace_member(workspace_id));
create policy "Owners and admins can delete tickets"
  on public.tickets for delete to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- messages: members read all (including internal notes) and write agent
-- replies or internal notes. Customer messages come from the widget (2.4) or
-- create_ticket(). Nobody edits or deletes messages.
create policy "Members can read messages"
  on public.messages for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can reply and add internal notes"
  on public.messages for insert to authenticated
  with check (
    private.is_workspace_member(workspace_id)
    and type in ('agent', 'internal_note')
  );

-- ticket_events: read-only history.
create policy "Members can read ticket history"
  on public.ticket_events for select to authenticated
  using (private.is_workspace_member(workspace_id));

-- tags: anyone on the team creates and uses tags; owners and admins rename
-- or delete them.
create policy "Members can read tags"
  on public.tags for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can add tags"
  on public.tags for insert to authenticated
  with check (private.is_workspace_member(workspace_id));
create policy "Owners and admins can edit tags"
  on public.tags for update to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]))
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));
create policy "Owners and admins can delete tags"
  on public.tags for delete to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

create policy "Members can read ticket tags"
  on public.ticket_tags for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can tag tickets"
  on public.ticket_tags for insert to authenticated
  with check (private.is_workspace_member(workspace_id));
create policy "Members can untag tickets"
  on public.ticket_tags for delete to authenticated
  using (private.is_workspace_member(workspace_id));

create policy "Members can read customer tags"
  on public.customer_tags for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can tag customers"
  on public.customer_tags for insert to authenticated
  with check (private.is_workspace_member(workspace_id));
create policy "Members can untag customers"
  on public.customer_tags for delete to authenticated
  using (private.is_workspace_member(workspace_id));

-- attachments: members read and add them, on messages of their workspace.
create policy "Members can read attachments"
  on public.attachments for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Members can add attachments"
  on public.attachments for insert to authenticated
  with check (private.is_workspace_member(workspace_id));

-- sla_policies and widget_settings: everyone reads, owners and admins edit.
create policy "Members can read SLA rules"
  on public.sla_policies for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Owners and admins can edit SLA rules"
  on public.sla_policies for update to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]))
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

create policy "Members can read widget settings"
  on public.widget_settings for select to authenticated
  using (private.is_workspace_member(workspace_id));
create policy "Owners and admins can edit widget settings"
  on public.widget_settings for update to authenticated
  using (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]))
  with check (private.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- notifications: each person sees and marks only their own, and only while
-- they're still in that workspace.
create policy "Users can read their notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) and private.is_workspace_member(workspace_id));
create policy "Users can mark their notifications read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()) and private.is_workspace_member(workspace_id))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Table privileges on top of RLS: which columns the app may write at all.
-- ---------------------------------------------------------------------------

revoke all on
  public.customers, public.conversations, public.ticket_categories, public.tickets,
  public.messages, public.ticket_events, public.tags, public.ticket_tags,
  public.customer_tags, public.attachments, public.sla_policies,
  public.notifications, public.widget_settings
from anon, authenticated;

grant select, delete on public.customers to authenticated;
grant insert (workspace_id, name, email, phone, notes) on public.customers to authenticated;
grant update (name, email, phone, notes) on public.customers to authenticated;

grant select on public.conversations to authenticated;

grant select, delete on public.ticket_categories to authenticated;
grant insert (workspace_id, name) on public.ticket_categories to authenticated;
grant update (name) on public.ticket_categories to authenticated;

grant select, delete on public.tickets to authenticated;
grant update (subject, status, priority, category_id, assignee_id) on public.tickets to authenticated;

grant select on public.messages to authenticated;
grant insert (workspace_id, conversation_id, type, body) on public.messages to authenticated;

grant select on public.ticket_events to authenticated;

grant select, delete on public.tags to authenticated;
grant insert (workspace_id, name, color) on public.tags to authenticated;
grant update (name, color) on public.tags to authenticated;

grant select, delete on public.ticket_tags to authenticated;
grant insert (workspace_id, ticket_id, tag_id) on public.ticket_tags to authenticated;

grant select, delete on public.customer_tags to authenticated;
grant insert (workspace_id, customer_id, tag_id) on public.customer_tags to authenticated;

grant select on public.attachments to authenticated;
grant insert (workspace_id, message_id, storage_path, file_name, content_type, size_bytes) on public.attachments to authenticated;

grant select on public.sla_policies to authenticated;
grant update (first_response_minutes, resolution_minutes) on public.sla_policies to authenticated;

grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

grant select on public.widget_settings to authenticated;
grant update (enabled, allowed_origins, greeting) on public.widget_settings to authenticated;

-- ---------------------------------------------------------------------------
-- create_ticket(): customer (existing or new), conversation, ticket, first
-- message and ticket number, in one transaction.
-- ---------------------------------------------------------------------------

create function public.create_ticket(
  p_workspace_id uuid,
  p_subject text,
  p_message text,
  p_customer_id uuid default null,
  p_customer_name text default null,
  p_customer_email text default null,
  p_priority public.ticket_priority default 'normal',
  p_category_id uuid default null,
  p_assignee_id uuid default null
)
returns table (ticket_id uuid, ticket_number integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_real_user();
  cust_id uuid := p_customer_id;
  conv_id uuid;
  new_number integer;
  new_ticket_id uuid;
  clean_email text := nullif(lower(btrim(coalesce(p_customer_email, ''))), '');
begin
  if not private.is_workspace_member(p_workspace_id) then
    raise exception 'You are not a member of this workspace.' using errcode = '42501';
  end if;

  if cust_id is not null then
    if not exists (select 1 from public.customers c where c.id = cust_id and c.workspace_id = p_workspace_id) then
      raise exception 'That customer was not found.' using errcode = 'P0001', hint = 'customer_not_found';
    end if;
  elsif clean_email is not null then
    -- Reuse the customer with this email, or add them.
    select c.id into cust_id from public.customers c
    where c.workspace_id = p_workspace_id and c.email = clean_email;
    if cust_id is null then
      insert into public.customers (workspace_id, name, email)
      values (p_workspace_id, nullif(btrim(coalesce(p_customer_name, '')), ''), clean_email)
      returning id into cust_id;
    end if;
  elsif nullif(btrim(coalesce(p_customer_name, '')), '') is not null then
    insert into public.customers (workspace_id, name)
    values (p_workspace_id, btrim(p_customer_name))
    returning id into cust_id;
  else
    raise exception 'Choose a customer, or give a name or email.' using errcode = 'P0001', hint = 'customer_required';
  end if;

  insert into public.conversations (workspace_id, customer_id, channel)
  values (p_workspace_id, cust_id, 'manual')
  returning id into conv_id;

  insert into private.ticket_counters (workspace_id, last_number)
  values (p_workspace_id, 1)
  on conflict (workspace_id) do update set last_number = private.ticket_counters.last_number + 1
  returning last_number into new_number;

  insert into public.tickets (workspace_id, conversation_id, number, subject, priority, category_id, assignee_id, created_by)
  values (p_workspace_id, conv_id, new_number, btrim(p_subject), coalesce(p_priority, 'normal'), p_category_id, p_assignee_id, uid)
  returning id into new_ticket_id;

  -- What the customer asked, as logged by the agent.
  insert into public.messages (workspace_id, conversation_id, type, body)
  values (p_workspace_id, conv_id, 'customer', p_message);

  return query select new_ticket_id, new_number;
end;
$$;

revoke execute on function public.create_ticket(uuid, text, text, uuid, text, text, public.ticket_priority, uuid, uuid) from public, anon;
grant execute on function public.create_ticket(uuid, text, text, uuid, text, text, public.ticket_priority, uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: private "attachments" bucket, files under <workspace_id>/…
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'attachments', 'attachments', false, 10485760,
  array[
    'image/png', 'image/jpeg', 'image/gif', 'image/webp',
    'application/pdf', 'text/plain', 'text/csv',
    'application/zip',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do nothing;

-- The workspace a storage path belongs to, or null if the first folder isn't
-- a valid id (so a malformed path is denied instead of raising an error).
create function private.storage_path_workspace(p_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return split_part(p_name, '/', 1)::uuid;
exception
  when invalid_text_representation then
    return null;
end;
$$;

revoke execute on function private.storage_path_workspace(text) from public, anon;
grant execute on function private.storage_path_workspace(text) to authenticated;

create policy "Members can read their workspace's attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'attachments'
    and private.is_workspace_member(private.storage_path_workspace(name))
  );

create policy "Members can upload attachments to their workspace"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and private.is_workspace_member(private.storage_path_workspace(name))
  );
