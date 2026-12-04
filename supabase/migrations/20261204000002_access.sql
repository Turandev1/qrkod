-- Permission functions, privileges and Row Level Security.

-- Effective permissions of the signed-in user; nothing for a deactivated or archived one.
-- A user_permissions row wins over the role, except for protected roles, and except that
-- a technician (a role with tickets.work) can never be granted other tickets.* rights:
-- "only own tickets" is fixed.
create function public.my_permissions() returns setof text
language sql stable security definer set search_path = '' as $$
  select p.key
  from public.profiles pr
  join public.roles r on r.id = pr.role_id
  cross join public.permissions p
  left join public.user_permissions up
    on up.user_id = pr.id and up.permission_key = p.key and not r.is_protected
    and not (up.granted and p.key like 'tickets.%' and p.key <> 'tickets.work' and exists (
      select 1 from public.role_permissions w
      where w.role_id = r.id and w.permission_key = 'tickets.work'
    ))
  where pr.id = auth.uid()
    and pr.is_active
    and pr.deleted_at is null
    and coalesce(up.granted, exists (
      select 1 from public.role_permissions rp
      where rp.role_id = r.id and rp.permission_key = p.key
    ))
$$;

create function public.has_permission(perm text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.my_permissions() as mine(key) where mine.key = perm)
$$;

-- May the current user give an account this role (or change an account that has it)?
create function public.can_manage_role(target_role_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.roles r
    where r.id = target_role_id
      and not r.is_protected
      and (public.has_permission('users.create') or public.has_permission('users.edit'))
      and (not r.is_admin_level or public.has_permission('users.manage_admins'))
  )
$$;

create function public.is_active_user() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and deleted_at is null
  )
$$;

-- Archiving/restoring needs <resource>.delete, any other change <resource>.edit.
-- Security invoker on purpose: current_user tells a user request from service_role and seed.
create function public.guard_archive() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if new.deleted_at is distinct from old.deleted_at
      and not public.has_permission(tg_argv[0] || '.delete') then
      raise insufficient_privilege using message = 'permission required: ' || tg_argv[0] || '.delete';
    end if;
    if (pg_catalog.to_jsonb(new) - array['deleted_at', 'updated_at'])
        is distinct from (pg_catalog.to_jsonb(old) - array['deleted_at', 'updated_at'])
      and not public.has_permission(tg_argv[0] || '.edit') then
      raise insufficient_privilege using message = 'permission required: ' || tg_argv[0] || '.edit';
    end if;
  end if;
  return new;
end
$$;

create trigger guard_archive before update on public.customers
  for each row execute function public.guard_archive('customers');
create trigger guard_archive before update on public.equipment
  for each row execute function public.guard_archive('equipment');

-- Privileges: start from nothing, whatever the platform defaults are.

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all functions in schema public to service_role;

grant execute on function
  public.my_permissions(),
  public.has_permission(text),
  public.can_manage_role(uuid),
  public.is_active_user()
to authenticated;

grant select on
  public.owner_companies, public.roles, public.permissions, public.role_permissions,
  public.user_permissions, public.profiles, public.customers, public.equipment,
  public.tickets, public.ticket_events, public.attachments
to authenticated;

-- Column grants: id, qr_token and timestamps are never chosen by users.
grant insert (name, address, phone, lat, lng) on public.customers to authenticated;
grant update (name, address, phone, lat, lng, deleted_at) on public.customers to authenticated;
grant insert (code, model, serial_number, customer_id, owner_company_id)
  on public.equipment to authenticated;
grant update (code, model, serial_number, customer_id, owner_company_id, deleted_at)
  on public.equipment to authenticated;
-- The default of equipment.code runs as the inserting user.
grant usage on sequence public.equipment_code_seq to authenticated;

-- Row Level Security.

alter table public.owner_companies enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_permissions enable row level security;
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.equipment enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_events enable row level security;
alter table public.attachments enable row level security;
alter table public.outbox enable row level security; -- no policies: server only

create policy select_active on public.roles for select to authenticated
  using ((select public.is_active_user()));
create policy select_active on public.permissions for select to authenticated
  using ((select public.is_active_user()));
create policy select_active on public.role_permissions for select to authenticated
  using ((select public.is_active_user()));

create policy select_own_or_users_view on public.user_permissions for select to authenticated
  using (
    (user_id = (select auth.uid()) and (select public.is_active_user()))
    or (select public.has_permission('users.view'))
  );

-- The own row stays visible so the app can notice deactivation.
create policy select_own_or_staff on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.has_permission('users.view'))
    or (select public.has_permission('tickets.view'))
  );

create policy select_equipment_view on public.owner_companies for select to authenticated
  using ((select public.has_permission('equipment.view')));

-- Technicians also see the customers and equipment of their own tickets.
create policy select_view_or_own_ticket on public.customers for select to authenticated
  using (
    (select public.has_permission('customers.view'))
    or ((select public.has_permission('tickets.work')) and exists (
      select 1 from public.tickets t
      where t.customer_id = customers.id and t.technician_id = (select auth.uid())
    ))
  );
create policy insert_create on public.customers for insert to authenticated
  with check ((select public.has_permission('customers.create')));
-- Which of the two permissions a change needs is decided by the guard_archive trigger.
create policy update_edit_or_delete on public.customers for update to authenticated
  using (
    (select public.has_permission('customers.edit'))
    or (select public.has_permission('customers.delete'))
  );

create policy select_view_or_own_ticket on public.equipment for select to authenticated
  using (
    (select public.has_permission('equipment.view'))
    or ((select public.has_permission('tickets.work')) and exists (
      select 1 from public.tickets t
      where t.equipment_id = equipment.id and t.technician_id = (select auth.uid())
    ))
  );
create policy insert_create on public.equipment for insert to authenticated
  with check ((select public.has_permission('equipment.create')));
create policy update_edit_or_delete on public.equipment for update to authenticated
  using (
    (select public.has_permission('equipment.edit'))
    or (select public.has_permission('equipment.delete'))
  );

-- Tickets are written by the server only.
create policy select_view_or_own on public.tickets for select to authenticated
  using (
    (select public.has_permission('tickets.view'))
    or (technician_id = (select auth.uid()) and (select public.has_permission('tickets.work')))
  );

-- Visible exactly when the parent ticket is (the subquery is subject to the tickets policy).
create policy select_with_ticket on public.ticket_events for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = ticket_events.ticket_id));
create policy select_with_ticket on public.attachments for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = attachments.ticket_id));
