-- 1. Create Roles Enum
create type public.app_role as enum ('superadmin', 'owner', 'worker', 'solo');

-- 2. Create Tenants Table
create table if not exists public.tenants (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  slug text,
  type text default 'personal', -- 'personal' or 'business'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
alter table public.tenants enable row level security;

-- 3. Create Tenant Members Table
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

-- 4. Add tenant_id to existing tables
alter table public.clients add column if not exists tenant_id uuid references public.tenants(id);
alter table public.client_visits add column if not exists tenant_id uuid references public.tenants(id);
alter table public.client_products add column if not exists tenant_id uuid references public.tenants(id);
alter table public.ad_hoc_clients add column if not exists tenant_id uuid references public.tenants(id);
alter table public.subscriptions add column if not exists tenant_id uuid references public.tenants(id);
alter table public.daily_route_orders add column if not exists tenant_id uuid references public.tenants(id);
alter table public.product_requests add column if not exists tenant_id uuid references public.tenants(id);
alter table public.piscineiro_profiles add column if not exists tenant_id uuid references public.tenants(id);

-- 5. Migration Data Script (Run once)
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

-- 6. Helper Functions
create or replace function public.is_superadmin()
returns boolean as $$
  select exists (
    select 1 from public.tenant_members
    where user_id = auth.uid() and role = 'superadmin'
  );
$$ language sql security definer;

create or replace function public.get_my_tenant_id()
returns uuid as $$
  select tenant_id from public.tenant_members
  where user_id = auth.uid()
  limit 1;
$$ language sql stable;

-- 7. RLS Policies for Tenants and Members
create policy "Users can view their own tenants"
  on public.tenants for select
  using (
    id in (select tenant_id from public.tenant_members where user_id = auth.uid())
    or public.is_superadmin()
  );

create policy "Users can view members of their tenants"
  on public.tenant_members for select
  using (
    tenant_id in (select tenant_id from public.tenant_members where user_id = auth.uid())
    or public.is_superadmin()
  );

-- Note: You will need to update RLS policies on other tables to use tenant_id instead of user_id
-- Example:
-- create policy "Tenant access" on public.clients
-- using (tenant_id in (select tenant_id from public.tenant_members where user_id = auth.uid()));
