-- What account management (M2) needs on top of the M1 access rules.

-- Effective permissions of any user, whether or not the account is active, so that
-- reactivating one can be judged by what it would be able to do. Not exposed to users.
create function public.permissions_of(target_id uuid) returns setof text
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
  where pr.id = target_id
    and coalesce(up.granted, exists (
      select 1 from public.role_permissions rp
      where rp.role_id = r.id and rp.permission_key = p.key
    ))
$$;

create or replace function public.my_permissions() returns setof text
language sql stable security definer set search_path = '' as $$
  select mine.key
  from public.permissions_of(auth.uid()) as mine(key)
  where public.is_active_user()
$$;

-- May the current user change this existing account (name, phone, role, password, active)?
-- A new role for it is checked separately with can_manage_role.
-- Nobody manages their own account or a protected one. An account that can manage users
-- counts as an admin, and nobody manages an account that can do more than they can
-- (tickets.work aside, which only technicians have).
create function public.can_manage_user(target_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_permission('users.edit') and exists (
    select 1
    from public.profiles pr
    join public.roles r on r.id = pr.role_id
    where pr.id = target_id
      and pr.id <> auth.uid()
      and pr.deleted_at is null
      and not r.is_protected
      and (public.has_permission('users.manage_admins') or (
        not r.is_admin_level
        and not exists (
          select 1 from public.permissions_of(pr.id) as theirs(key)
          where theirs.key in ('users.create', 'users.edit', 'users.delete', 'users.manage_admins')
        )
      ))
      and not exists (
        select 1 from public.permissions_of(pr.id) as theirs(key)
        where theirs.key <> 'tickets.work' and not public.has_permission(theirs.key)
      )
  )
$$;

-- Signs the user out everywhere (deactivation, password reset). Refresh tokens go with
-- the sessions. A ban alone would let old tokens work again once it is lifted.
create function public.revoke_sessions(target_id uuid) returns void
language sql security definer set search_path = '' as $$
  delete from auth.sessions where user_id = target_id
$$;

revoke all on function
  public.permissions_of(uuid),
  public.can_manage_user(uuid),
  public.revoke_sessions(uuid)
from public, anon, authenticated;

grant execute on function public.can_manage_user(uuid) to authenticated;
grant execute on function
  public.permissions_of(uuid),
  public.can_manage_user(uuid),
  public.revoke_sessions(uuid)
to service_role;
