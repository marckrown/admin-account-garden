create type public.app_role as enum ('admin');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create or replace function public.make_first_user_admin()
returns trigger language plpgsql security definer set search_path = public
as $$ begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end $$;
revoke execute on function public.make_first_user_admin() from public, anon, authenticated;
create trigger on_auth_user_created_admin after insert on auth.users for each row execute function public.make_first_user_admin();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'New product',
  description text not null default '',
  category text not null default 'Scripts',
  price numeric(10,2) not null default 0,
  image_url text not null default '',
  buy_url text not null default '',
  framework text not null default 'Standalone',
  featured boolean not null default false,
  published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.products (published, sort_order);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Public reads published products" on public.products for select to anon using (published);
create policy "Read products" on public.products for select to authenticated using (published or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert products" on public.products for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update products" on public.products for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete products" on public.products for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.site_settings to anon, authenticated;
grant update on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
alter table public.site_settings enable row level security;
create policy "Anyone reads settings" on public.site_settings for select to anon, authenticated using (true);
create policy "Admins update settings" on public.site_settings for update to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

insert into public.site_settings (id, data) values (1, '{}'::jsonb);

insert into public.products (name, description, category, price, framework, featured, sort_order) values
('Advanced Garage System', 'Multi-property garages with impound, vehicle transfer and live previews. Fully configurable and optimized at 0.00ms idle.', 'Scripts', 24.99, 'QBCore / ESX', true, 1),
('Pillbox Hospital MLO', 'Fully furnished interior with surgery rooms, helipad and custom lighting. Streamed and ready to drop in.', 'Maps', 34.99, 'Standalone', true, 2),
('Phone & Banking UI', 'Sleek in-game phone with banking, messages and a dark/light theme.', 'Scripts', 29.99, 'QBCore / ESX', true, 3),
('Police Vehicle Pack', '12 lore-friendly patrol units with liveries, extras and handling files.', 'Vehicles', 19.99, 'Standalone', false, 4),
('Drug Lab Heists', 'Multi-stage heist missions with progression, cooldowns and police alerts.', 'Scripts', 22.99, 'QBCore', false, 5),
('Clothing Store Bundle', '200+ streamed clothing items for male and female peds.', 'Clothing', 14.99, 'Standalone', false, 6);