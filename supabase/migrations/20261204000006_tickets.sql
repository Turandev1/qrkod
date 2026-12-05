-- The ticket cycle (M3). Who may do what is decided on the server (lib/tickets); the functions
-- here make each change and its history row one transaction. All are for service_role only
-- (the default privileges of the first migration give nobody else execute or table access).

-- Private bucket: files go in and out through signed URLs made by the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ticket-files', 'ticket-files', false, 52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']
);

-- Hits of the public form.
create table public.rate_limits (
  id bigint generated always as identity primary key,
  key text not null,
  created_at timestamptz not null default now()
);
create index rate_limits_key_idx on public.rate_limits (key, created_at);
alter table public.rate_limits enable row level security; -- no policies: server only

-- Counts a hit and returns true, or returns false when the key already has max_hits
-- within the window.
create function public.take_rate_limit(limit_key text, max_hits int, window_seconds int)
returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(limit_key, 0));
  delete from public.rate_limits r
    where r.key = limit_key
      and r.created_at < pg_catalog.now() - pg_catalog.make_interval(secs => window_seconds);
  if (select pg_catalog.count(*) from public.rate_limits r where r.key = limit_key) >= max_hits then
    return false;
  end if;
  insert into public.rate_limits (key) values (limit_key);
  return true;
end
$$;

-- Returns the ticket number, or null when there is no such fridge in use. A second open
-- ticket for the fridge fails on tickets_one_open_per_equipment (23505).
create function public.create_ticket(
  p_id uuid,
  p_qr_token text,
  p_fault_type public.fault_type,
  p_contact_phone text,
  p_description text default null,
  p_source text default 'qr',
  p_external_ref text default null,
  -- [{"path": "...", "kind": "photo" | "video"}]
  p_files jsonb default '[]'
) returns bigint
language plpgsql set search_path = '' as $$
declare
  fridge record;
  new_number bigint;
begin
  -- The share lock makes this wait for a concurrent archiving of the fridge, and vice versa.
  select e.id, e.customer_id into fridge
    from public.equipment e
    join public.customers c on c.id = e.customer_id
    where e.qr_token = p_qr_token and e.deleted_at is null and c.deleted_at is null
    for share of e;
  if not found then
    return null;
  end if;

  insert into public.tickets (
    id, equipment_id, customer_id, fault_type, description, contact_phone, source, external_ref
  ) values (
    p_id, fridge.id, fridge.customer_id, p_fault_type, p_description, p_contact_phone,
    p_source, p_external_ref
  ) returning number into new_number;

  insert into public.attachments (ticket_id, path, kind)
    select p_id, f.path, f.kind::public.attachment_kind
    from pg_catalog.jsonb_to_recordset(p_files) as f(path text, kind text);

  insert into public.ticket_events (ticket_id, event, new_status)
    values (p_id, 'ticket.created', 'new');

  return new_number;
end
$$;

-- Who can be given a ticket.
create function public.assignable_technicians()
returns table (id uuid, full_name text, phone text)
language sql stable set search_path = '' as $$
  select pr.id, pr.full_name, pr.phone
  from public.profiles pr
  where pr.is_active and pr.deleted_at is null
    and exists (
      select 1 from public.permissions_of(pr.id) as theirs(key) where theirs.key = 'tickets.work'
    )
  order by pr.full_name, pr.id
$$;

-- Applies a change decided by the server, only if the ticket is still as the server saw it:
-- returns false otherwise. A null p_new_status leaves the status (a note).
create function public.change_ticket(
  p_ticket_id uuid,
  p_actor_id uuid,
  p_event text,
  p_expected_status public.ticket_status,
  p_expected_technician uuid default null,
  p_new_status public.ticket_status default null,
  p_technician_id uuid default null,
  p_work_done text default null,
  p_note text default null
) returns boolean
language plpgsql set search_path = '' as $$
declare
  current record;
begin
  select t.status, t.technician_id into current
    from public.tickets t
    where t.id = p_ticket_id and t.deleted_at is null
    for update;
  if not found
    or current.status <> p_expected_status
    or current.technician_id is distinct from p_expected_technician then
    return false;
  end if;

  if p_technician_id is not null and not exists (
    select 1 from public.assignable_technicians() a where a.id = p_technician_id
  ) then
    raise check_violation using message = 'not an assignable technician';
  end if;

  if p_new_status is not null then
    update public.tickets t set
      status = p_new_status,
      technician_id = coalesce(p_technician_id, t.technician_id),
      work_done = coalesce(p_work_done, t.work_done),
      accepted_at = case when p_new_status = 'accepted' then pg_catalog.now() else t.accepted_at end,
      assigned_at = case when p_new_status = 'assigned' then pg_catalog.now() else t.assigned_at end,
      completed_at = case when p_new_status = 'awaiting_confirmation'
        then pg_catalog.now() else t.completed_at end,
      closed_at = case when p_new_status = 'closed' then pg_catalog.now() else t.closed_at end,
      cancelled_at = case when p_new_status = 'cancelled'
        then pg_catalog.now() else t.cancelled_at end
    where t.id = p_ticket_id;
  end if;

  insert into public.ticket_events (ticket_id, event, old_status, new_status, actor_id, note)
  values (
    p_ticket_id, p_event,
    case when p_new_status is not null then current.status end,
    p_new_status, p_actor_id, p_note
  );
  return true;
end
$$;

-- A fridge with an open ticket cannot be archived. Moving it is allowed: the ticket keeps
-- the store it was opened in. Security definer: the rule must see every ticket.
create function public.guard_equipment_open_ticket() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.tickets t
    where t.equipment_id = new.id
      and t.status not in ('closed', 'cancelled')
      and t.deleted_at is null
  ) then
    raise restrict_violation using message = 'the equipment has an open ticket';
  end if;
  return new;
end
$$;

create trigger guard_equipment_open_ticket before update on public.equipment
  for each row when (old.deleted_at is null and new.deleted_at is not null)
  execute function public.guard_equipment_open_ticket();
