-- Atualiza a função handle_new_user para respeitar o account_type (solo ou company)
create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_tenant_id uuid;
  user_role public.app_role;
  acc_type text;
begin
  -- Ler o tipo de conta dos metadados (padrão para 'company' se nulo, para garantir acesso)
  acc_type := new.raw_user_meta_data->>'account_type';
  
  if acc_type = 'solo' then
    user_role := 'solo';
  else
    user_role := 'owner';
  end if;

  -- Create Profile
  insert into public.profiles (id, email, name, account_type, company_name)
  values (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'name',
    acc_type,
    new.raw_user_meta_data->>'company_name'
  );

  -- Create Tenant
  -- Se for empresa, usa o nome da empresa ou cria um nome baseado no usuário
  insert into public.tenants (name, slug, type)
  values (
    coalesce(new.raw_user_meta_data->>'company_name', coalesce(new.raw_user_meta_data->>'name', 'Meu') || ' Workspace'), 
    lower(regexp_replace(coalesce(new.raw_user_meta_data->>'company_name', coalesce(new.raw_user_meta_data->>'name', 'workspace')), '\s+', '-', 'g')) || '-' || substr(md5(random()::text), 1, 6),
    case when acc_type = 'solo' then 'personal' else 'business' end
  )
  returning id into new_tenant_id;

  -- Add User as Member com a Role correta
  insert into public.tenant_members (tenant_id, user_id, role)
  values (new_tenant_id, new.id, user_role);

  return new;
end;
$$ language plpgsql security definer;
