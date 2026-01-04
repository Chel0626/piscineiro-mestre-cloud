-- Helper function to check if user is superadmin
create or replace function public.is_superadmin()
returns boolean as $$
  select exists (
    select 1 from public.tenant_members
    where user_id = auth.uid() and role = 'superadmin'
  );
$$ language sql security definer;

-- Helper function to get user's role in a specific tenant
create or replace function public.get_user_role(target_tenant_id uuid)
returns public.app_role as $$
  select role from public.tenant_members
  where user_id = auth.uid() and tenant_id = target_tenant_id
  limit 1;
$$ language sql stable;

-- Helper function to check if user is a member of the tenant
create or replace function public.is_tenant_member(target_tenant_id uuid)
returns boolean as $$
  select exists (
    select 1 from public.tenant_members
    where user_id = auth.uid() and tenant_id = target_tenant_id
  );
$$ language sql stable;

-- =============================================================================
-- 1. CLIENTS (Base de Clientes)
-- =============================================================================
drop policy if exists "Users can view own clients" on public.clients;
drop policy if exists "Users can insert own clients" on public.clients;
drop policy if exists "Users can update own clients" on public.clients;
drop policy if exists "Users can delete own clients" on public.clients;

-- Superadmin: All access
create policy "Superadmin full access clients" on public.clients
  for all using (public.is_superadmin());

-- Owner/Solo: Full access to their tenant
create policy "Owner/Solo full access clients" on public.clients
  for all
  using (
    public.get_user_role(tenant_id) in ('owner', 'solo')
  );

-- Worker: Read-only access to tenant clients (to see address, details)
create policy "Worker view tenant clients" on public.clients
  for select
  using (
    public.get_user_role(tenant_id) = 'worker'
  );

-- =============================================================================
-- 2. DAILY ROUTE ORDERS (Roteiros)
-- =============================================================================
-- Note: daily_route_orders has (user_id, date) as PK. 
-- user_id here refers to the WORKER assigned to the route.

drop policy if exists "Users can manage their own route orders" on public.daily_route_orders;

-- Superadmin: All access
create policy "Superadmin full access routes" on public.daily_route_orders
  for all using (public.is_superadmin());

-- Owner/Solo: Can manage ALL routes in their tenant (assigning to workers)
create policy "Owner/Solo manage tenant routes" on public.daily_route_orders
  for all
  using (
    public.get_user_role(tenant_id) in ('owner', 'solo')
  );

-- Worker: Can ONLY view their OWN assigned routes
create policy "Worker view own routes" on public.daily_route_orders
  for select
  using (
    public.get_user_role(tenant_id) = 'worker' 
    and user_id = auth.uid()
  );

-- Worker: Can update their own routes (e.g. marking as done, if applicable)
create policy "Worker update own routes" on public.daily_route_orders
  for update
  using (
    public.get_user_role(tenant_id) = 'worker' 
    and user_id = auth.uid()
  );

-- =============================================================================
-- 3. CLIENT VISITS (Relatórios de Visita)
-- =============================================================================
drop policy if exists "Users can view own client visits" on public.client_visits;
drop policy if exists "Users can insert own client visits" on public.client_visits;
drop policy if exists "Users can update own client visits" on public.client_visits;
drop policy if exists "Users can delete own client visits" on public.client_visits;

-- Superadmin: All access
create policy "Superadmin full access visits" on public.client_visits
  for all using (public.is_superadmin());

-- Owner/Solo: Full access to tenant visits
create policy "Owner/Solo full access visits" on public.client_visits
  for all
  using (
    public.get_user_role(tenant_id) in ('owner', 'solo')
  );

-- Worker: Can VIEW all visits in tenant (history)
create policy "Worker view tenant visits" on public.client_visits
  for select
  using (
    public.get_user_role(tenant_id) = 'worker'
  );

-- Worker: Can INSERT visits (create reports) for tenant
create policy "Worker insert visits" on public.client_visits
  for insert
  with check (
    public.get_user_role(tenant_id) = 'worker'
  );

-- Worker: Can UPDATE their OWN visits (e.g. fix typo)
create policy "Worker update own visits" on public.client_visits
  for update
  using (
    public.get_user_role(tenant_id) = 'worker'
    and user_id = auth.uid()
  );

-- =============================================================================
-- 4. CLIENT PRODUCTS (Estoque/Produtos)
-- =============================================================================
drop policy if exists "Users can view own client products" on public.client_products;
drop policy if exists "Users can insert own client products" on public.client_products;
drop policy if exists "Users can update own client products" on public.client_products;
drop policy if exists "Users can delete own client products" on public.client_products;

-- Superadmin: All access
create policy "Superadmin full access products" on public.client_products
  for all using (public.is_superadmin());

-- Owner/Solo: Full access
create policy "Owner/Solo full access products" on public.client_products
  for all
  using (
    public.get_user_role(tenant_id) in ('owner', 'solo')
  );

-- Worker: Read-only (check stock)
create policy "Worker view products" on public.client_products
  for select
  using (
    public.get_user_role(tenant_id) = 'worker'
  );

-- =============================================================================
-- 5. PRODUCT REQUESTS (Solicitações de Produtos)
-- =============================================================================
drop policy if exists "Users can manage their own product requests" on public.product_requests;

-- Superadmin: All access
create policy "Superadmin full access requests" on public.product_requests
  for all using (public.is_superadmin());

-- Owner/Solo: Full access
create policy "Owner/Solo full access requests" on public.product_requests
  for all
  using (
    public.get_user_role(tenant_id) in ('owner', 'solo')
  );

-- Worker: Can create requests
create policy "Worker create requests" on public.product_requests
  for insert
  with check (
    public.get_user_role(tenant_id) = 'worker'
  );

-- Worker: Can view own requests
create policy "Worker view own requests" on public.product_requests
  for select
  using (
    public.get_user_role(tenant_id) = 'worker'
    and user_id = auth.uid()
  );

