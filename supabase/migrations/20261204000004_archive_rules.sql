-- A fridge that is not archived always belongs to a store that is not archived: its QR
-- code opens a page with that store. Enforced here so a direct API request cannot skip it.
-- Security definer: the rule must see every row, whatever the user may read.

create function public.guard_store_archive() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.equipment e where e.customer_id = new.id and e.deleted_at is null
  ) then
    raise restrict_violation using message = 'the store still has equipment';
  end if;
  return new;
end
$$;

create function public.guard_equipment_store() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- The share lock makes this wait for a concurrent archiving of the store, and vice versa.
  perform 1 from public.customers c
    where c.id = new.customer_id and c.deleted_at is null
    for share;
  if not found then
    raise restrict_violation using message = 'the store is archived';
  end if;
  return new;
end
$$;

-- Triggers fire in name order, so the permission check (guard_archive) comes first.
create trigger guard_store_archive before update on public.customers
  for each row when (old.deleted_at is null and new.deleted_at is not null)
  execute function public.guard_store_archive();
create trigger guard_equipment_store before insert or update of customer_id, deleted_at
  on public.equipment
  for each row when (new.deleted_at is null)
  execute function public.guard_equipment_store();
