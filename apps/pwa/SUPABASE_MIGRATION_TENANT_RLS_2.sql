alter table public.temporary_reschedules add column if not exists tenant_id uuid references public.tenants(id);

-- Backfill
do $$
begin
  update public.temporary_reschedules t
  set tenant_id = tm.tenant_id
  from public.tenant_members tm
  where t.user_id = tm.user_id
  and tm.role = 'owner'
  and t.tenant_id is null;
end $$;

-- RLS
alter table public.temporary_reschedules enable row level security;

-- Drop existing policies if any (assuming default deny or user_id based)
drop policy if exists "Users can manage their own reschedules" on public.temporary_reschedules;

create policy "Tenant members can view temporary reschedules" on public.temporary_reschedules
  for select using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can insert temporary reschedules" on public.temporary_reschedules
  for insert with check (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can update temporary reschedules" on public.temporary_reschedules
  for update using (tenant_id in (select public.get_my_tenant_ids()));

create policy "Tenant members can delete temporary reschedules" on public.temporary_reschedules
  for delete using (tenant_id in (select public.get_my_tenant_ids()));
