-- SUPABASE_ALL_RULES.sql
-- Consolidação de políticas de RLS, permissões e regras de acesso

-- Função auxiliar para checar ownership sem recursão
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
        AND role IN ('owner', 'solo', 'superadmin')
    );
END;
$$;

-- Função auxiliar genérica para membros do tenant
CREATE OR REPLACE FUNCTION public.is_member_of_tenant(check_tenant_id uuid)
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
    );
END;
$$;

-- ATIVAR RLS EM TODAS AS TABELAS
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ad_hoc_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temporary_reschedules ENABLE ROW LEVEL SECURITY;

-- GARANTIR COLUNAS CRÍTICAS (Evita erro 42703 se a coluna ainda não existir no banco)
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS worker_id UUID REFERENCES auth.users(id);
ALTER TABLE public.ad_hoc_clients ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id);
ALTER TABLE public.ad_hoc_clients ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id);
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.product_requests ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id);
ALTER TABLE public.product_requests ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);
ALTER TABLE public.temporary_reschedules ADD COLUMN IF NOT EXISTS client_id UUID REFERENCES public.clients(id);
ALTER TABLE public.temporary_reschedules ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- CLIENTS
DROP POLICY IF EXISTS "Owners can view all clients" ON public.clients;
CREATE POLICY "Owners can view all clients" ON public.clients
    FOR SELECT USING (public.is_owner_of_tenant(tenant_id));

DROP POLICY IF EXISTS "Workers can view assigned clients" ON public.clients;
CREATE POLICY "Workers can view assigned clients" ON public.clients
    FOR SELECT USING (public.is_member_of_tenant(tenant_id) AND (worker_id = auth.uid() OR type = 'ad-hoc'));

DROP POLICY IF EXISTS "Owners can manage clients" ON public.clients;
CREATE POLICY "Owners can manage clients" ON public.clients
    FOR ALL USING (public.is_owner_of_tenant(tenant_id));

DROP POLICY IF EXISTS "Members can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Members can insert ad-hoc clients" ON public.clients;
CREATE POLICY "Members can insert ad-hoc clients" ON public.clients
    FOR INSERT WITH CHECK (
        public.is_member_of_tenant(tenant_id) AND 
        (public.is_owner_of_tenant(tenant_id) OR type = 'ad-hoc')
    );

DROP POLICY IF EXISTS "Workers can update assigned clients" ON public.clients;
CREATE POLICY "Workers can update assigned clients" ON public.clients
    FOR UPDATE USING (worker_id = auth.uid());

-- AD_HOC_CLIENTS
DROP POLICY IF EXISTS "Owners can manage ad_hoc_clients" ON public.ad_hoc_clients;
DROP POLICY IF EXISTS "Members can manage ad_hoc_clients" ON public.ad_hoc_clients;
CREATE POLICY "Members can manage ad_hoc_clients" ON public.ad_hoc_clients
    FOR ALL USING (
        public.is_owner_of_tenant(tenant_id) OR 
        user_id = auth.uid() OR
        client_id IN (SELECT id FROM public.clients WHERE worker_id = auth.uid())
    )
    WITH CHECK (public.is_member_of_tenant(tenant_id));

DROP POLICY IF EXISTS "Members can view ad_hoc_clients" ON public.ad_hoc_clients;
CREATE POLICY "Members can view ad_hoc_clients" ON public.ad_hoc_clients
    FOR SELECT USING (
        public.is_owner_of_tenant(tenant_id) OR 
        user_id = auth.uid() OR
        client_id IN (SELECT id FROM public.clients WHERE worker_id = auth.uid())
    );

-- VISITS
DROP POLICY IF EXISTS "Members can view visits" ON public.visits;
CREATE POLICY "Members can view visits" ON public.visits
    FOR SELECT USING (
        public.is_owner_of_tenant(tenant_id) OR 
        user_id = auth.uid() OR
        client_id IN (SELECT id FROM public.clients WHERE worker_id = auth.uid())
    );

DROP POLICY IF EXISTS "Members can manage visits" ON public.visits;
CREATE POLICY "Members can manage visits" ON public.visits
    FOR ALL USING (
        public.is_owner_of_tenant(tenant_id) OR 
        user_id = auth.uid() OR
        client_id IN (SELECT id FROM public.clients WHERE worker_id = auth.uid())
    )
    WITH CHECK (public.is_member_of_tenant(tenant_id));

DROP POLICY IF EXISTS "Members can insert visits" ON public.visits;
DROP POLICY IF EXISTS "Owners can update visits" ON public.visits;

-- INVOICES
DROP POLICY IF EXISTS "Owners can manage invoices" ON public.invoices;
CREATE POLICY "Owners can manage invoices" ON public.invoices
    FOR ALL USING (public.is_owner_of_tenant(tenant_id));

DROP POLICY IF EXISTS "Members can view invoices" ON public.invoices;
CREATE POLICY "Members can view invoices" ON public.invoices
    FOR SELECT USING (public.is_member_of_tenant(tenant_id));

-- PRODUCT_REQUESTS
DROP POLICY IF EXISTS "Members can manage product_requests" ON public.product_requests;
CREATE POLICY "Members can manage product_requests" ON public.product_requests
    FOR ALL USING (
        public.is_owner_of_tenant(tenant_id) OR 
        user_id = auth.uid() OR
        client_id IN (SELECT id FROM public.clients WHERE worker_id = auth.uid())
    )
    WITH CHECK (public.is_member_of_tenant(tenant_id));

DROP POLICY IF EXISTS "Members can view product_requests" ON public.product_requests;
DROP POLICY IF EXISTS "Members can insert product_requests" ON public.product_requests;
DROP POLICY IF EXISTS "Owners can manage product_requests" ON public.product_requests;

-- TEMPORARY_RESCHEDULES
DROP POLICY IF EXISTS "Members can view reschedules" ON public.temporary_reschedules;
CREATE POLICY "Members can view reschedules" ON public.temporary_reschedules
    FOR SELECT USING (
        public.is_owner_of_tenant(tenant_id) OR 
        user_id = auth.uid() OR
        client_id IN (SELECT id FROM public.clients WHERE worker_id = auth.uid())
    );

DROP POLICY IF EXISTS "Members can manage reschedules" ON public.temporary_reschedules;
CREATE POLICY "Members can manage reschedules" ON public.temporary_reschedules
    FOR ALL USING (
        public.is_owner_of_tenant(tenant_id) OR 
        user_id = auth.uid() OR
        client_id IN (SELECT id FROM public.clients WHERE worker_id = auth.uid())
    )
    WITH CHECK (public.is_member_of_tenant(tenant_id));

-- TENANTS & PROFILES (Já definidos em base, mas garantindo aqui)
-- Nota: Profiles e Tenant Members costumam ter regras próprias para evitar recursão

-- TENANTS
ALTER TABLE public.tenants ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can view their tenant" ON public.tenants;
CREATE POLICY "Members can view their tenant" ON public.tenants
    FOR SELECT USING (public.is_member_of_tenant(id));

DROP POLICY IF EXISTS "Owners can update their tenant" ON public.tenants;
CREATE POLICY "Owners can update their tenant" ON public.tenants
    FOR UPDATE USING (public.is_owner_of_tenant(id));

-- PROFILES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (id = auth.uid());

-- TENANT_MEMBERS
ALTER TABLE public.tenant_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own memberships" ON public.tenant_members;
CREATE POLICY "Users can view own memberships" ON public.tenant_members
    FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Owners can manage members" ON public.tenant_members;
CREATE POLICY "Owners can manage members" ON public.tenant_members
    FOR ALL USING (public.is_owner_of_tenant(tenant_id));
