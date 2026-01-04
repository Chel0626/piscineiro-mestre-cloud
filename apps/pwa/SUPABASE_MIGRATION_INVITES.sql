-- Create Invitations Table
create table if not exists public.invitations (
  id uuid default uuid_generate_v4() primary key,
  tenant_id uuid references public.tenants(id) on delete cascade not null,
  email text not null,
  role public.app_role not null default 'worker',
  token text not null unique,
  status text not null default 'pending', -- pending, accepted, expired
  invited_by uuid references auth.users(id) not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  expires_at timestamp with time zone default timezone('utc'::text, now() + interval '7 days') not null,
  unique(tenant_id, email)
);

-- Enable RLS
alter table public.invitations enable row level security;

-- Policies for Invitations
-- Owners can view/create/delete invitations for their tenant
create policy "Tenant members can view invitations"
  on public.invitations for select
  using (
    tenant_id in (
      select tenant_id from public.tenant_members 
      where user_id = auth.uid() 
      and role in ('owner', 'superadmin')
    )
  );

create policy "Tenant owners can create invitations"
  on public.invitations for insert
  with check (
    tenant_id in (
      select tenant_id from public.tenant_members 
      where user_id = auth.uid() 
      and role in ('owner', 'superadmin')
    )
  );

create policy "Tenant owners can delete invitations"
  on public.invitations for delete
  using (
    tenant_id in (
      select tenant_id from public.tenant_members 
      where user_id = auth.uid() 
      and role in ('owner', 'superadmin')
    )
  );

-- Function to accept invitation
create or replace function public.accept_invitation(token_param text)
returns json
language plpgsql
security definer
as $$
declare
  invite_record record;
  user_id uuid;
  existing_member record;
begin
  -- Get current user
  user_id := auth.uid();
  if user_id is null then
    return json_build_object('success', false, 'error', 'User not authenticated');
  end if;

  -- Find invitation
  select * into invite_record
  from public.invitations
  where token = token_param
  and status = 'pending'
  and expires_at > now();

  if invite_record is null then
    return json_build_object('success', false, 'error', 'Invalid or expired invitation');
  end if;

  -- Check if email matches (optional, but good for security)
  -- For now, we assume the user who clicked the link is the intended one or we allow claiming
  -- Ideally we check if auth.email() == invite_record.email

  -- Check if already a member
  select * into existing_member
  from public.tenant_members
  where tenant_id = invite_record.tenant_id
  and user_id = user_id;

  if existing_member is not null then
    -- Already a member, just update invite status
    update public.invitations set status = 'accepted' where id = invite_record.id;
    return json_build_object('success', true, 'message', 'Already a member');
  end if;

  -- Add to tenant members
  insert into public.tenant_members (tenant_id, user_id, role)
  values (invite_record.tenant_id, user_id, invite_record.role);

  -- Update invitation status
  update public.invitations set status = 'accepted' where id = invite_record.id;

  return json_build_object('success', true, 'tenant_id', invite_record.tenant_id);
end;
$$;
