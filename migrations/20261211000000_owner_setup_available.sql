-- RedLine Customs: enable the one-time owner setup check.
-- This belongs in Supabase's migration directory (not drizzle/migrations).
create or replace function public.owner_setup_available()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.user_roles
    where role = 'admin'::public.app_role
  );
$$;

revoke all on function public.owner_setup_available() from public;
grant execute on function public.owner_setup_available() to anon, authenticated;
