-- Create enum for report status
create type public.report_status as enum ('pending_review', 'sent');

-- Create service_visits table if it doesn't exist
create table if not exists public.service_visits (
  id uuid default gen_random_uuid() primary key,
  tenant_id uuid references public.tenants(id) not null,
  client_id uuid references public.clients(id) not null,
  worker_id uuid references auth.users(id) not null,
  status public.report_status default 'pending_review',
  visit_date timestamp with time zone default now(),
  details jsonb default '{}'::jsonb, -- Stores pH, chlorine, photos, notes
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Enable RLS
alter table public.service_visits enable row level security;

-- Policies
-- Owner can view all visits in their tenant
create policy "Owners can view all visits in their tenant"
  on public.service_visits for select
  using (
    exists (
      select 1 from public.tenant_members
      where tenant_members.user_id = auth.uid()
      and tenant_members.tenant_id = service_visits.tenant_id
      and tenant_members.role = 'owner'
    )
  );

-- Owner can update visits (to approve/send)
create policy "Owners can update visits in their tenant"
  on public.service_visits for update
  using (
    exists (
      select 1 from public.tenant_members
      where tenant_members.user_id = auth.uid()
      and tenant_members.tenant_id = service_visits.tenant_id
      and tenant_members.role = 'owner'
    )
  );

-- Workers can insert their own visits
create policy "Workers can insert their own visits"
  on public.service_visits for insert
  with check (
    auth.uid() = worker_id
    and
    exists (
      select 1 from public.tenant_members
      where tenant_members.user_id = auth.uid()
      and tenant_members.tenant_id = service_visits.tenant_id
    )
  );

-- Workers can view their own visits
create policy "Workers can view their own visits"
  on public.service_visits for select
  using (
    auth.uid() = worker_id
  );

-- Function to auto-send reports after 4 hours (Conceptual - would be run by pg_cron or Edge Function)
-- create or replace function check_pending_reports() ...
