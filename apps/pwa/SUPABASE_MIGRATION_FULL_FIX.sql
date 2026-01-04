-- =============================================================================
-- 1. ESTRUTURA DE TENANTS (MULTI-INQUILINO)
-- =============================================================================

-- Create Roles Enum
do $$ begin
    create type public.app_role as enum ('superadmin', 'owner', 'worker', 'solo');
exception
    when duplicate_object then null;
end $$;

-- Create Tenants Table
create table if not exists public.tenants (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  slug text,
  type text default 'personal', -- 'personal' or 'business'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.tenants enable row level security;

-- Create Tenant Members Table
create table if not exists public.tenant_members (
  id uuid default uuid_generate_v4() primary key,
  tenant_id uuid references public.tenants(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null default 'worker',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(tenant_id, user_id)
);
alter table public.tenant_members enable row level security;

-- Add tenant_id to existing tables
alter table public.clients add column if not exists tenant_id uuid references public.tenants(id);
alter table public.client_visits add column if not exists tenant_id uuid references public.tenants(id);
alter table public.client_products add column if not exists tenant_id uuid references public.tenants(id);
alter table public.ad_hoc_clients add column if not exists tenant_id uuid references public.tenants(id);
alter table public.subscriptions add column if not exists tenant_id uuid references public.tenants(id);
alter table public.daily_route_orders add column if not exists tenant_id uuid references public.tenants(id);
alter table public.product_requests add column if not exists tenant_id uuid references public.tenants(id);
alter table public.piscineiro_profiles add column if not exists tenant_id uuid references public.tenants(id);

-- =============================================================================
-- 2. MIGRAÇÃO DE DADOS (USUÁRIOS EXISTENTES -> TENANTS)
-- =============================================================================
do $$
declare
  user_rec record;
  new_tenant_id uuid;
begin
  for user_rec in select id, email from auth.users loop
    -- Check if user already has a tenant member record
    if not exists (select 1 from public.tenant_members where user_id = user_rec.id) then
      -- Create Personal Tenant
      insert into public.tenants (name, type)
      values ('Personal Workspace', 'personal')
      returning id into new_tenant_id;

      -- Create Member (Solo)
      insert into public.tenant_members (tenant_id, user_id, role)
      values (new_tenant_id, user_rec.id, 'solo');

      -- Update existing resources to belong to this tenant
      update public.clients set tenant_id = new_tenant_id where user_id = user_rec.id;
      update public.client_visits set tenant_id = new_tenant_id where user_id = user_rec.id;
      update public.client_products set tenant_id = new_tenant_id where user_id = user_rec.id;
      update public.ad_hoc_clients set tenant_id = new_tenant_id where user_id = user_rec.id;
      update public.subscriptions set tenant_id = new_tenant_id where user_id = user_rec.id;
      update public.daily_route_orders set tenant_id = new_tenant_id where user_id = user_rec.id;
      update public.product_requests set tenant_id = new_tenant_id where user_id = user_rec.id;
      update public.piscineiro_profiles set tenant_id = new_tenant_id where id = user_rec.id;
    end if;
  end loop;
end $$;

-- =============================================================================
-- 3. FUNÇÕES AUXILIARES E SEGURANÇA (RLS)
-- =============================================================================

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

-- RLS Policies for Tenants and Members
drop policy if exists "Users can view their own tenants" on public.tenants;
create policy "Users can view their own tenants"
  on public.tenants for select
  using (
    id in (select tenant_id from public.tenant_members where user_id = auth.uid())
    or public.is_superadmin()
  );

drop policy if exists "Users can view members of their tenants" on public.tenant_members;
create policy "Users can view members of their tenants"
  on public.tenant_members for select
  using (
    tenant_id in (select tenant_id from public.tenant_members where user_id = auth.uid())
    or public.is_superadmin()
  );

-- =============================================================================
-- 4. CORREÇÃO DE PERFIL E TABELAS FALTANTES
-- =============================================================================

-- Garante que a tabela piscineiro_profiles existe
create table if not exists public.piscineiro_profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  nome text,
  sobrenome text,
  email text,
  telefone text,
  cidade text,
  estado text,
  cep text,
  endereco text,
  empresa text,
  experiencia text,
  especialidades jsonb,
  certificacoes jsonb,
  biografia text,
  site text,
  instagram text,
  whatsapp text,
  disponivel boolean,
  aceita_emergencia boolean,
  raio_atendimento numeric,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.piscineiro_profiles enable row level security;

-- =============================================================================
-- 5. POLÍTICAS DE ACESSO (RLS) ATUALIZADAS
-- =============================================================================

-- CLIENTS
drop policy if exists "Users can view own clients" on public.clients;
drop policy if exists "Users can insert own clients" on public.clients;
drop policy if exists "Users can update own clients" on public.clients;
drop policy if exists "Users can delete own clients" on public.clients;
drop policy if exists "Superadmin full access clients" on public.clients;
drop policy if exists "Owner/Solo full access clients" on public.clients;
drop policy if exists "Worker view tenant clients" on public.clients;

create policy "Superadmin full access clients" on public.clients for all using (public.is_superadmin());
create policy "Owner/Solo full access clients" on public.clients for all using (public.get_user_role(tenant_id) in ('owner', 'solo'));
create policy "Worker view tenant clients" on public.clients for select using (public.get_user_role(tenant_id) = 'worker');

-- DAILY ROUTE ORDERS
drop policy if exists "Users can manage their own route orders" on public.daily_route_orders;
drop policy if exists "Superadmin full access routes" on public.daily_route_orders;
drop policy if exists "Owner/Solo manage tenant routes" on public.daily_route_orders;
drop policy if exists "Worker view own routes" on public.daily_route_orders;
drop policy if exists "Worker update own routes" on public.daily_route_orders;

create policy "Superadmin full access routes" on public.daily_route_orders for all using (public.is_superadmin());
create policy "Owner/Solo manage tenant routes" on public.daily_route_orders for all using (public.get_user_role(tenant_id) in ('owner', 'solo'));
create policy "Worker view own routes" on public.daily_route_orders for select using (public.get_user_role(tenant_id) = 'worker' and user_id = auth.uid());
create policy "Worker update own routes" on public.daily_route_orders for update using (public.get_user_role(tenant_id) = 'worker' and user_id = auth.uid());

-- CLIENT VISITS
drop policy if exists "Users can view own client visits" on public.client_visits;
drop policy if exists "Users can insert own client visits" on public.client_visits;
drop policy if exists "Users can update own client visits" on public.client_visits;
drop policy if exists "Users can delete own client visits" on public.client_visits;
drop policy if exists "Superadmin full access visits" on public.client_visits;
drop policy if exists "Owner/Solo full access visits" on public.client_visits;
drop policy if exists "Worker view tenant visits" on public.client_visits;
drop policy if exists "Worker insert visits" on public.client_visits;
drop policy if exists "Worker update own visits" on public.client_visits;

create policy "Superadmin full access visits" on public.client_visits for all using (public.is_superadmin());
create policy "Owner/Solo full access visits" on public.client_visits for all using (public.get_user_role(tenant_id) in ('owner', 'solo'));
create policy "Worker view tenant visits" on public.client_visits for select using (public.get_user_role(tenant_id) = 'worker');
create policy "Worker insert visits" on public.client_visits for insert with check (public.get_user_role(tenant_id) = 'worker');
create policy "Worker update own visits" on public.client_visits for update using (public.get_user_role(tenant_id) = 'worker' and user_id = auth.uid());

-- PISCINEIRO PROFILES
drop policy if exists "Users can manage their own piscineiro profile" on public.piscineiro_profiles;
create policy "Users can manage their own piscineiro profile" on public.piscineiro_profiles for all using (auth.uid() = id) with check (auth.uid() = id);
grant all on public.piscineiro_profiles to authenticated;
