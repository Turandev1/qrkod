-- As with can_manage_user: nobody gives a role that can do more than they can
-- (tickets.work aside), or they could create such an account and sign in as it.
create or replace function public.can_manage_role(target_role_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.roles r
    where r.id = target_role_id
      and not r.is_protected
      and (public.has_permission('users.create') or public.has_permission('users.edit'))
      and (not r.is_admin_level or public.has_permission('users.manage_admins'))
      and not exists (
        select 1 from public.role_permissions rp
        where rp.role_id = r.id
          and rp.permission_key <> 'tickets.work'
          and not public.has_permission(rp.permission_key)
      )
  )
$$;
