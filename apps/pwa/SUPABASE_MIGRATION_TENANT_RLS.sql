-- Add tenant_id to tables
alter table public.clients add column if not exists tenant_id uuid references public.tenants(id);
alter table public.client_visits add column if not exists tenant_id uuid references public.tenants(id);
alter table public.client_products add column if not exists tenant_id uuid references public.tenants(id);
alter table public.ad_hoc_clients add column if not exists tenant_id uuid references public.tenants(id);
alter table public.daily_route_orders add column if not exists tenant_id uuid references public.tenants(id);
alter table public.product_requests add column if not exists tenant_id uuid references public.tenants(id);
alter table public.piscineiro_profiles add column if not exists tenant_id uuid references public.tenants(id);

-- Backfill tenant_id
-- We assume that for existing data, the user_id on the record is the owner of the tenant.
-- We can find the tenant_id by looking up the tenant_members table where user_id matches and role is 'owner'.
do $$
declare
  t_name text;
begin
  -- Tables with user_id column
  foreach t_name in array array['clients', 'client_visits', 'client_products', 'ad_hoc_clients', 'daily_route_orders', 'product_requests']
  loop
    execute format('
      update public.%I t
      set tenant_id = tm.tenant_id
      from public.tenant_members tm
      where t.user_id = tm.user_id
      and tm.role = ''owner''
      and t.tenant_id is null;
    ', t_name);
  end loop;

  -- Special case for piscineiro_profiles where id is the user_id
  update public.piscineiro_profiles t
  set tenant_id = tm.tenant_id
  from public.tenant_members tm
  where t.id = tm.user_id
  and tm.role = 'owner'
  and t.tenant_id is null;
end $$;

-- Helper function to check tenant access
create or replace function public.get_my_tenant_ids()
returns setof uuid
language sql
security definer
stable
as $$
  select tenant_id from public.tenant_members where user_id = auth.uid();
$$;

-- Update RLS Policies

-- Clients
drop policy if exists "Users can view own clients" on public.clients;
drop policy if exists "Users can insert own clients" on public.clients;
drop policy if exists "Users can update own clients" on public.clients;
drop policy if exists "Users can delete own clients" on public.clients;

create policy "Tenant members can view clients" on public.clients
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert clients" on public.clients
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update clients" on public.clients
  for update using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can delete clients" on public.clients
  for delete using (tenant_id in (select public.get_my_tenant_ids()));

-- Client Visits
drop policy if exists "Users can view own client visits" on public.client_visits;
drop policy if exists "Users can insert own client visits" on public.client_visits;
drop policy if exists "Users can update own client visits" on public.client_visits;
drop policy if exists "Users can delete own client visits" on public.client_visits;

create policy "Tenant members can view client visits" on public.client_visits
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert client visits" on public.client_visits
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update client visits" on public.client_visits
  for update using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can delete client visits" on public.client_visits
  for delete using (tenant_id in (select public.get_my_tenant_ids()));

-- Client Products
drop policy if exists "Users can view own client products" on public.client_products;
drop policy if exists "Users can insert own client products" on public.client_products;
drop policy if exists "Users can update own client products" on public.client_products;
drop policy if exists "Users can delete own client products" on public.client_products;

create policy "Tenant members can view client products" on public.client_products
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert client products" on public.client_products
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update client products" on public.client_products
  for update using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can delete client products" on public.client_products
  for delete using (tenant_id in (select public.get_my_tenant_ids()));

-- Ad-hoc Clients
drop policy if exists "Users can view own ad-hoc clients" on public.ad_hoc_clients;
drop policy if exists "Users can insert own ad-hoc clients" on public.ad_hoc_clients;
drop policy if exists "Users can update own ad-hoc clients" on public.ad_hoc_clients;
drop policy if exists "Users can delete own ad-hoc clients" on public.ad_hoc_clients;

create policy "Tenant members can view ad-hoc clients" on public.ad_hoc_clients
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert ad-hoc clients" on public.ad_hoc_clients
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update ad-hoc clients" on public.ad_hoc_clients
  for update using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can delete ad-hoc clients" on public.ad_hoc_clients
  for delete using (tenant_id in (select public.get_my_tenant_ids()));

-- Daily Route Orders
drop policy if exists "Users can manage their own route orders" on public.daily_route_orders;

create policy "Tenant members can view route orders" on public.daily_route_orders
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert route orders" on public.daily_route_orders
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update route orders" on public.daily_route_orders
  for update using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can delete route orders" on public.daily_route_orders
  for delete using (tenant_id in (select public.get_my_tenant_ids()));

-- Product Requests
drop policy if exists "Users can manage their own product requests" on public.product_requests;

create policy "Tenant members can view product requests" on public.product_requests
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert product requests" on public.product_requests
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update product requests" on public.product_requests
  for update using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can delete product requests" on public.product_requests
  for delete using (tenant_id in (select public.get_my_tenant_ids()));

-- Piscineiro Profiles
drop policy if exists "Users can manage their own piscineiro profile" on public.piscineiro_profiles;

create policy "Tenant members can view piscineiro profiles" on public.piscineiro_profiles
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert piscineiro profiles" on public.piscineiro_profiles
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update piscineiro profiles" on public.piscineiro_profiles
  for update using (tenant_id in (select public.get_my_tenant_ids()));

-- Update handle_new_user to create tenant
create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_tenant_id uuid;
begin
  -- Create Profile
  insert into public.profiles (id, email, name)
  values (new.id, new.email, new.raw_user_meta_data->>'name');

  -- Create Personal Tenant
  insert into public.tenants (name, slug)
  values (coalesce(new.raw_user_meta_data->>'name', 'My Workspace') || '''s Workspace', lower(regexp_replace(coalesce(new.raw_user_meta_data->>'name', 'workspace'), '\s+', '-', 'g')) || '-' || substr(md5(random()::text), 1, 6))
  returning id into new_tenant_id;

  -- Add User as Owner
  insert into public.tenant_members (tenant_id, user_id, role)
  values (new_tenant_id, new.id, 'owner');

  return new;
end;
$$ language plpgsql security definer;
