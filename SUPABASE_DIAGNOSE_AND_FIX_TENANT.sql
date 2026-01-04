-- ============================================================
-- DIAGNÓSTICO E CORREÇÃO DA ESTRUTURA MULTI-TENANT
-- Execute este script no Supabase SQL Editor
-- ============================================================

-- ======================================
-- PARTE 1: DIAGNÓSTICO
-- ======================================

-- 1.1 Verificar usuários sem tenant_members
SELECT 'Usuários SEM tenant_members' as problema, p.id, p.email, p.name, p.account_type
FROM profiles p
LEFT JOIN tenant_members tm ON p.id = tm.user_id
WHERE tm.id IS NULL;

-- 1.2 Verificar usuários com múltiplos tenant_members (não deveria existir)
SELECT 'Usuários com MÚLTIPLOS tenant_members' as problema, user_id, COUNT(*) as total
FROM tenant_members
GROUP BY user_id
HAVING COUNT(*) > 1;

-- 1.3 Verificar tenants órfãos (sem nenhum membro)
SELECT 'Tenants SEM membros (órfãos)' as problema, t.id, t.name
FROM tenants t
LEFT JOIN tenant_members tm ON t.id = tm.tenant_id
WHERE tm.id IS NULL;

-- 1.4 Verificar clientes sem tenant_id
SELECT 'Clientes SEM tenant_id' as problema, id, name
FROM clients
WHERE tenant_id IS NULL;

-- 1.5 Ver estrutura atual de um usuário específico (substitua o email)
-- SELECT 
--     p.id as user_id,
--     p.email,
--     p.account_type,
--     tm.role,
--     tm.tenant_id,
--     t.name as tenant_name,
--     t.type as tenant_type
-- FROM profiles p
-- LEFT JOIN tenant_members tm ON p.id = tm.user_id
-- LEFT JOIN tenants t ON tm.tenant_id = t.id
-- WHERE p.email = 'SEU_EMAIL@AQUI.COM';

-- ======================================
-- PARTE 2: CORREÇÃO DO TRIGGER handle_new_user
-- ======================================

-- Este trigger é executado quando um novo usuário é criado
-- Ele cria: 1) Profile, 2) Tenant (se não for worker), 3) tenant_members

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_tenant_id UUID;
  user_role public.app_role;
  acc_type TEXT;
BEGIN
  -- Ler o tipo de conta dos metadados
  acc_type := COALESCE(new.raw_user_meta_data->>'account_type', 'company');
  
  -- Define a role baseada no tipo de conta
  CASE acc_type
    WHEN 'solo' THEN user_role := 'solo';
    WHEN 'worker' THEN user_role := 'worker';
    ELSE user_role := 'owner';
  END CASE;

  -- 1. Create Profile (sempre)
  INSERT INTO public.profiles (id, email, name, account_type, company_name)
  VALUES (
    new.id, 
    new.email, 
    COALESCE(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    acc_type,
    new.raw_user_meta_data->>'company_name'
  )
  ON CONFLICT (id) DO NOTHING;

  -- 2. Se for worker, não cria tenant próprio (será adicionado a existente via API)
  IF acc_type = 'worker' THEN
     RETURN new;
  END IF;

  -- 3. Criar Tenant para solo/company
  INSERT INTO public.tenants (name, slug, type)
  VALUES (
    COALESCE(
      new.raw_user_meta_data->>'company_name', 
      COALESCE(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)) || '''s Workspace'
    ), 
    lower(regexp_replace(
      COALESCE(new.raw_user_meta_data->>'company_name', COALESCE(new.raw_user_meta_data->>'name', 'workspace')), 
      '[^a-zA-Z0-9]+', '-', 'g'
    )) || '-' || substr(md5(random()::text), 1, 6),
    CASE WHEN acc_type = 'solo' THEN 'personal' ELSE 'business' END
  )
  RETURNING id INTO new_tenant_id;

  -- 4. Vincular usuário ao tenant
  INSERT INTO public.tenant_members (tenant_id, user_id, role)
  VALUES (new_tenant_id, new.id, user_role);

  RETURN new;
EXCEPTION WHEN OTHERS THEN
  -- Log do erro mas não falha o signup
  RAISE WARNING 'handle_new_user error for %: %', new.id, SQLERRM;
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recriar o trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ======================================
-- PARTE 3: CORREÇÃO DE RLS POLICIES
-- ======================================

-- Helper function para obter tenant_ids do usuário atual
CREATE OR REPLACE FUNCTION public.get_my_tenant_ids()
RETURNS SETOF UUID AS $$
  SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function para verificar se é owner de um tenant
CREATE OR REPLACE FUNCTION public.is_owner_of_tenant(check_tenant_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM tenant_members
    WHERE tenant_id = check_tenant_id
    AND user_id = auth.uid()
    AND role = 'owner'
  );
END;
$$;

-- ======================================
-- RLS para tenant_members (CRÍTICO - evita recursão)
-- ======================================
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own membership" ON tenant_members;
DROP POLICY IF EXISTS "Users can view their own tenant membership" ON tenant_members;
DROP POLICY IF EXISTS "Owners can view all members in their tenant" ON tenant_members;
DROP POLICY IF EXISTS "Owners can manage tenant members" ON tenant_members;

-- Permite ver sua própria associação
CREATE POLICY "Users can view their own membership"
ON tenant_members FOR SELECT
USING (user_id = auth.uid());

-- Owners podem ver todos os membros do seu tenant (usando função SECURITY DEFINER)
CREATE POLICY "Owners can view all members in their tenant"
ON tenant_members FOR SELECT
USING (public.is_owner_of_tenant(tenant_id));

-- Owners podem inserir/atualizar/deletar membros do seu tenant
CREATE POLICY "Owners can manage tenant members"
ON tenant_members FOR ALL
USING (public.is_owner_of_tenant(tenant_id));

-- ======================================
-- RLS para tenants
-- ======================================
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their tenants" ON tenants;
CREATE POLICY "Users can view their tenants"
ON tenants FOR SELECT
USING (id IN (SELECT public.get_my_tenant_ids()));

-- ======================================
-- RLS para clients
-- ======================================
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenant members can view clients" ON clients;
DROP POLICY IF EXISTS "Tenant members can manage clients" ON clients;

CREATE POLICY "Tenant members can view clients"
ON clients FOR SELECT
USING (tenant_id IN (SELECT public.get_my_tenant_ids()));

CREATE POLICY "Tenant members can manage clients"
ON clients FOR ALL
USING (tenant_id IN (SELECT public.get_my_tenant_ids()));

-- ======================================
-- RLS para product_requests
-- ======================================
ALTER TABLE product_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Tenant members can view product_requests" ON product_requests;
DROP POLICY IF EXISTS "Tenant members can manage product_requests" ON product_requests;

CREATE POLICY "Tenant members can view product_requests"
ON product_requests FOR SELECT
USING (tenant_id IN (SELECT public.get_my_tenant_ids()));

CREATE POLICY "Tenant members can manage product_requests"
ON product_requests FOR ALL
USING (tenant_id IN (SELECT public.get_my_tenant_ids()));

-- ======================================
-- RLS para profiles (usuários podem ver/editar próprio perfil)
-- ======================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Owners can view tenant member profiles" ON profiles;

CREATE POLICY "Users can view own profile"
ON profiles FOR SELECT
USING (id = auth.uid());

CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
USING (id = auth.uid());

-- Owners podem ver perfis dos membros do seu tenant
CREATE POLICY "Owners can view tenant member profiles"
ON profiles FOR SELECT
USING (
  id IN (
    SELECT tm.user_id 
    FROM tenant_members tm 
    WHERE tm.tenant_id IN (SELECT public.get_my_tenant_ids())
  )
);

-- ======================================
-- PARTE 4: CORRIGIR DADOS EXISTENTES
-- ======================================

-- 4.1 Criar tenants para usuários que não tem (exceto workers)
DO $$
DECLARE
  rec RECORD;
  new_tenant_id UUID;
BEGIN
  FOR rec IN 
    SELECT p.id, p.email, p.name, p.account_type, p.company_name
    FROM profiles p
    LEFT JOIN tenant_members tm ON p.id = tm.user_id
    WHERE tm.id IS NULL
      AND (p.account_type IS NULL OR p.account_type != 'worker')
  LOOP
    -- Criar tenant
    INSERT INTO tenants (name, slug, type)
    VALUES (
      COALESCE(rec.company_name, rec.name || '''s Workspace', 'Workspace'),
      'tenant-' || substr(md5(random()::text), 1, 8),
      CASE WHEN rec.account_type = 'solo' THEN 'personal' ELSE 'business' END
    )
    RETURNING id INTO new_tenant_id;
    
    -- Vincular usuário
    INSERT INTO tenant_members (tenant_id, user_id, role)
    VALUES (
      new_tenant_id, 
      rec.id, 
      CASE WHEN rec.account_type = 'solo' THEN 'solo' ELSE 'owner' END
    );
    
    RAISE NOTICE 'Criado tenant % para usuário %', new_tenant_id, rec.email;
  END LOOP;
END $$;

-- 4.2 Deletar tenants órfãos (sem membros)
DELETE FROM tenants t
WHERE NOT EXISTS (
  SELECT 1 FROM tenant_members tm WHERE tm.tenant_id = t.id
);

-- ======================================
-- VERIFICAÇÃO FINAL
-- ======================================
SELECT 'VERIFICAÇÃO FINAL' as status;

SELECT 
    'Usuários' as tabela,
    COUNT(*) as total,
    COUNT(CASE WHEN tm.id IS NOT NULL THEN 1 END) as com_tenant,
    COUNT(CASE WHEN tm.id IS NULL THEN 1 END) as sem_tenant
FROM profiles p
LEFT JOIN tenant_members tm ON p.id = tm.user_id;

SELECT 
    'Tenants' as tabela,
    COUNT(*) as total,
    COUNT(CASE WHEN tm.id IS NOT NULL THEN 1 END) as com_membros,
    COUNT(CASE WHEN tm.id IS NULL THEN 1 END) as orfaos
FROM tenants t
LEFT JOIN tenant_members tm ON t.id = tm.tenant_id;

SELECT 
    'Clientes' as tabela,
    COUNT(*) as total,
    COUNT(CASE WHEN tenant_id IS NOT NULL THEN 1 END) as com_tenant,
    COUNT(CASE WHEN tenant_id IS NULL THEN 1 END) as sem_tenant
FROM clients;

