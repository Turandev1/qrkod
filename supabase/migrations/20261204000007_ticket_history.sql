-- Which technician an assignment was for: after a change the ticket keeps only the last one.
alter table public.ticket_events add column technician_id uuid references public.profiles;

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
  return true;
end
$$;

-- As before, and hits older than a day go whatever their key: an address that never comes
-- back would otherwise stay forever. No window may be longer than that.
create or replace function public.take_rate_limit(limit_key text, max_hits int, window_seconds int)
returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(limit_key, 0));
  delete from public.rate_limits r
    where r.created_at < pg_catalog.now() - interval '1 day'
      or (r.key = limit_key
        and r.created_at < pg_catalog.now() - pg_catalog.make_interval(secs => window_seconds));
  if (select pg_catalog.count(*) from public.rate_limits r where r.key = limit_key) >= max_hits then
    return false;
  end if;
  insert into public.rate_limits (key) values (limit_key);
  return true;
end
$$;
