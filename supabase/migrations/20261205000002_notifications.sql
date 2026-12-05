-- Telegram notifications (M4). The ticket functions write the outbox in the same transaction
-- as the change; the server sends from it. Everything here is for service_role only.

alter table public.outbox
  add column next_attempt_at timestamptz not null default now(),
  add column last_error text,
  drop constraint outbox_status_check,
  -- skipped: no longer worth sending (the ticket moved on, nobody to tell).
  add constraint outbox_status_check check (status in ('pending', 'sent', 'failed', 'skipped'));
create index outbox_due_idx on public.outbox (next_attempt_at) where status = 'pending';
create index outbox_ticket_idx on public.outbox ((payload ->> 'ticket_id'));

-- The one-time code of a "connect Telegram" link; one per user.
create table public.telegram_links (
  user_id uuid primary key references public.profiles on delete cascade,
  code text not null unique,
  expires_at timestamptz not null
);
alter table public.telegram_links enable row level security; -- no policies: server only

-- Hands out due rows and counts the attempt. Moving next_attempt_at is a lease: another
-- sender leaves the row alone while this one works on it.
create function public.claim_outbox(p_limit int default 10) returns setof public.outbox
language sql set search_path = '' as $$
  update public.outbox o
  set attempts = o.attempts + 1,
    next_attempt_at = pg_catalog.now() + interval '2 minutes'
  where o.id in (
    select d.id from public.outbox d
    where d.status = 'pending' and d.next_attempt_at <= pg_catalog.now()
    order by d.created_at
    limit p_limit
    for update skip locked
  )
  returning o.*
$$;

-- As before, plus the outbox row.
create or replace function public.create_ticket(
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

  insert into public.outbox (event, channel, payload)
    values ('ticket.created', 'telegram', pg_catalog.jsonb_build_object('ticket_id', p_id));

  return new_number;
end
$$;

-- As before, plus the outbox row of an assignment.
create or replace function public.change_ticket(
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

  insert into public.ticket_events (
    ticket_id, event, old_status, new_status, actor_id, technician_id, note
  ) values (
    p_ticket_id, p_event,
    case when p_new_status is not null then current.status end,
    p_new_status, p_actor_id, p_technician_id, p_note
  );

  if p_event = 'ticket.assigned' then
    insert into public.outbox (event, channel, payload)
    values (
      p_event, 'telegram',
      pg_catalog.jsonb_build_object('ticket_id', p_ticket_id, 'technician_id', p_technician_id)
    );
  end if;
  return true;
end
$$;
