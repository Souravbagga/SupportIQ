-- Faster, stricter workspace time zone check.
--
-- The previous check looked each name up in pg_timezone_names. That view reads
-- every time zone file on disk (about 600) on each call; on a cold or busy
-- server this took over 8 seconds and hit the statement timeout.
--
-- Instead, copy the real region names once into a small indexed table and look
-- names up there. Only names from the time zone database itself can be in it,
-- so POSIX-style strings Postgres would also accept ("America/New_York+5",
-- "Europe/London5", "XYZ+5") and abbreviations ("PST") are rejected.
--
-- If Postgres's time zone data gains a new zone later, a migration that runs
-- the insert below again adds it.

create table private.time_zone_names (
  name text primary key
);

insert into private.time_zone_names (name)
select name
from pg_catalog.pg_timezone_names
where name ~ '^(UTC|[A-Za-z_]+(/[A-Za-z0-9_+-]+)+)$'
  and name !~ '^(posix|right)/'
on conflict do nothing;

revoke all on private.time_zone_names from public, anon, authenticated;

-- SECURITY DEFINER so the lookup works for signed-in users, who have no
-- access to the private table itself.
create or replace function private.validate_workspace_timezone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from private.time_zone_names t where t.name = new.timezone) then
    raise exception 'Unknown time zone: %', new.timezone using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke execute on function private.validate_workspace_timezone() from public, anon, authenticated;
