-- Tables, triggers and reference data. Access rules are in the next migration.

-- Nothing created from here on is open to anon or authenticated unless a migration grants it.
-- Execute on functions is granted to PUBLIC globally, so that default is revoked without a schema.
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;
alter default privileges for role postgres in schema public grant all on tables to service_role;
alter default privileges for role postgres in schema public grant all on sequences to service_role;
alter default privileges for role postgres in schema public grant all on functions to service_role;

create extension if not exists pgcrypto with schema extensions;

create type public.ticket_status as enum (
  'new', 'accepted', 'assigned', 'on_the_way', 'in_repair', 'waiting_parts',
  'awaiting_confirmation', 'closed', 'cancelled'
);
create type public.fault_type as enum (
  'not_cooling', 'compressor', 'lighting', 'door', 'leaking', 'other'
);
create type public.attachment_kind as enum ('photo', 'video');

create table public.owner_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  is_protected boolean not null default false,
  is_admin_level boolean not null default false
);

create table public.permissions (
  key text primary key
);

create table public.role_permissions (
  role_id uuid not null references public.roles on delete cascade,
  permission_key text not null references public.permissions on delete cascade,
  primary key (role_id, permission_key)
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text unique check (phone ~ '^\+994[0-9]{9}$'),
  role_id uuid not null references public.roles,
  telegram_chat_id text,
  is_active boolean not null default true,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- granted = false takes away a permission the role has.
create table public.user_permissions (
  user_id uuid not null references public.profiles on delete cascade,
  permission_key text not null references public.permissions on delete cascade,
  granted boolean not null,
  primary key (user_id, permission_key)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text not null,
  phone text,
  lat double precision,
  lng double precision,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence public.equipment_code_seq;

create table public.equipment (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    default 'AZ-' || lpad(nextval('public.equipment_code_seq')::text, 6, '0'),
  -- Printed on the fridge as /s/<qr_token>.
  qr_token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  model text,
  serial_number text,
  customer_id uuid not null references public.customers,
  owner_company_id uuid not null references public.owner_companies,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter sequence public.equipment_code_seq owned by public.equipment.code;

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  equipment_id uuid not null references public.equipment,
  -- The store at the time of opening; the equipment may move later.
  customer_id uuid not null references public.customers,
  fault_type public.fault_type not null,
  description text,
  contact_phone text not null,
  status public.ticket_status not null default 'new',
  technician_id uuid references public.profiles,
  work_done text,
  source text not null default 'qr',
  external_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  accepted_at timestamptz,
  assigned_at timestamptz,
  completed_at timestamptz,
  closed_at timestamptz,
  cancelled_at timestamptz,
  deleted_at timestamptz
);
create unique index tickets_one_open_per_equipment on public.tickets (equipment_id)
  where status not in ('closed', 'cancelled') and deleted_at is null;
create index tickets_technician_id_idx on public.tickets (technician_id);
create index tickets_status_idx on public.tickets (status);
create index tickets_created_at_idx on public.tickets (created_at);
create index tickets_customer_id_idx on public.tickets (customer_id);

create table public.ticket_events (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets,
  event text not null,
  old_status public.ticket_status,
  new_status public.ticket_status,
  -- Null for public requests.
  actor_id uuid references public.profiles,
  note text,
  created_at timestamptz not null default now()
);
create index ticket_events_ticket_id_idx on public.ticket_events (ticket_id);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets,
  path text not null unique,
  kind public.attachment_kind not null,
  created_at timestamptz not null default now()
);
create index attachments_ticket_id_idx on public.attachments (ticket_id);

create table public.outbox (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  channel text not null,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  attempts int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end
$$;

create trigger set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.customers
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.equipment
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.tickets
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.outbox
  for each row execute function public.set_updated_at();

-- Reference data (needed in production too).

insert into public.owner_companies (name) values ('Sahib şirkət');

insert into public.roles (key, name, is_protected, is_admin_level) values
  ('super_admin', 'Super admin', true, true),
  ('admin', 'Admin', false, true),
  ('dispatcher', 'Dispetçer', false, false),
  ('technician', 'Texnik', false, false);

-- Must match PERMISSIONS and ROLE_PERMISSIONS in lib/rbac/permissions.ts.
insert into public.permissions (key) values
  ('tickets.view'), ('tickets.accept'), ('tickets.assign'), ('tickets.cancel'),
  ('tickets.close'), ('tickets.note'), ('tickets.work'),
  ('users.view'), ('users.create'), ('users.edit'), ('users.delete'), ('users.manage_admins'),
  ('customers.view'), ('customers.create'), ('customers.edit'), ('customers.delete'),
  ('equipment.view'), ('equipment.create'), ('equipment.edit'), ('equipment.delete'),
  ('equipment.print_qr'),
  ('reports.view');

insert into public.role_permissions (role_id, permission_key)
select r.id, p.key
from public.roles r
join public.permissions p on case r.key
  when 'super_admin' then p.key <> 'tickets.work'
  when 'admin' then p.key not in ('tickets.work', 'users.manage_admins')
  when 'dispatcher' then p.key in (
    'tickets.view', 'tickets.accept', 'tickets.assign', 'tickets.cancel',
    'tickets.close', 'tickets.note', 'customers.view', 'equipment.view')
  when 'technician' then p.key = 'tickets.work'
end;
