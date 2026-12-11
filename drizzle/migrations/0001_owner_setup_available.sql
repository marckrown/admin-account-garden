-- RedLine Custom: secure one-time owner setup visibility.
-- The existing on_auth_user_created_admin trigger grants admin to the first
-- auth user. This function only reports whether an owner/admin already exists.
create or replace function public.owner_setup_available()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1 from public.user_roles where role = 'admin'
  );
$$;

revoke all on function public.owner_setup_available() from public;
grant execute on function public.owner_setup_available() to anon, authenticated;
