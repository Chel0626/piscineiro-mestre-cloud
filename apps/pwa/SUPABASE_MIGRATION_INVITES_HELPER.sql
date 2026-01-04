-- Function to get invitation details (publicly safe)
create or replace function public.get_invitation_details(token_param text)
returns json
language plpgsql
security definer
as $$
declare
  invite_record record;
  tenant_name text;
  inviter_name text;
begin
  select i.*, t.name as tenant_name, p.name as inviter_name
  into invite_record
  from public.invitations i
  join public.tenants t on t.id = i.tenant_id
  join public.profiles p on p.id = i.invited_by
  where i.token = token_param
  and i.status = 'pending'
  and i.expires_at > now();

  if invite_record is null then
    return json_build_object('valid', false);
  end if;

  return json_build_object(
    'valid', true,
    'tenant_name', invite_record.tenant_name,
    'inviter_name', invite_record.inviter_name,
    'email', invite_record.email
  );
end;
$$;
