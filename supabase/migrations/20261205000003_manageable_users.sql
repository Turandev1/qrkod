-- The users list asks once for everyone the current user may change, not once per account.
-- An array, so the API's row limit does not apply. Row Level Security still applies.
create function public.manageable_user_ids() returns uuid[]
language sql stable set search_path = '' as $$
  select coalesce(array_agg(pr.id), '{}')
  from public.profiles pr
  where public.can_manage_user(pr.id)
$$;

grant execute on function public.manageable_user_ids() to authenticated;
