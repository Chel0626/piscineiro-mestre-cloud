-- Recria a função e o trigger para garantir que novos usuários funcionem
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_tenant_id UUID;
  user_role public.app_role;
  acc_type TEXT;
BEGIN
  -- Ler o tipo de conta dos metadados
  acc_type := new.raw_user_meta_data->>'account_type';
  
  -- Define a role baseada no tipo de conta
  IF acc_type = 'solo' THEN
    user_role := 'solo';
  ELSE
    user_role := 'owner'; -- Padrão para company ou undefined
  END IF;

  -- 1. Create Profile
  INSERT INTO public.profiles (id, email, name, account_type, company_name)
  VALUES (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'name',
    acc_type,
    new.raw_user_meta_data->>'company_name'
  );

  -- 2. Create Tenant (apenas se não for worker criado manualmente via API, mas o trigger roda no signup)
  -- Se o metadata tiver 'account_type' = 'worker', talvez não devêssemos criar tenant?
  -- Mas workers são criados via API admin, que não dispara esse trigger se usarmos service role? 
  -- Auth triggers disparam sempre que insert em auth.users acontece.
  
  IF acc_type = 'worker' THEN
     -- Workers não criam tenants próprios, eles são adicionados a existentes.
     -- Apenas criamos o profile.
     RETURN new;
  END IF;

  INSERT INTO public.tenants (name, slug, type)
  VALUES (
    COALESCE(new.raw_user_meta_data->>'company_name', COALESCE(new.raw_user_meta_data->>'name', 'Meu') || ' Workspace'), 
    lower(regexp_replace(COALESCE(new.raw_user_meta_data->>'company_name', COALESCE(new.raw_user_meta_data->>'name', 'workspace')), '\s+', '-', 'g')) || '-' || substr(md5(random()::text), 1, 6),
    CASE WHEN acc_type = 'solo' THEN 'personal' ELSE 'business' END
  )
  RETURNING id INTO new_tenant_id;

  -- 3. Add User as Member
  INSERT INTO public.tenant_members (tenant_id, user_id, role)
  VALUES (new_tenant_id, new.id, user_role);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Garantir que o trigger existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
