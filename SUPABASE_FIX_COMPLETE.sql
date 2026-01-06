-- =====================================================
-- CORREÇÃO COMPLETA DE PROBLEMAS DE RLS E COLUNAS
-- Data: 2026-01-05
-- Problemas corrigidos:
-- 1. View client_visits não tem user_id (usar tabela visits)
-- 2. Profiles não permite SELECT por membros do tenant
-- 3. Product_requests não permite INSERT/SELECT corretamente
-- 4. Service_visits não permite SELECT corretamente
-- 5. Tenants não permite UPDATE para logo_url/cover_url
-- =====================================================

-- =====================================================
-- PARTE 1: Corrigir políticas da tabela PROFILES
-- =====================================================

-- Permitir que membros do tenant vejam perfis uns dos outros
DROP POLICY IF EXISTS "Users can view profiles of same tenant" ON public.profiles;
CREATE POLICY "Users can view profiles of same tenant" ON public.profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members tm1
            JOIN public.tenant_members tm2 ON tm1.tenant_id = tm2.tenant_id
            WHERE tm1.user_id = auth.uid()
            AND tm2.user_id = profiles.id
        )
    );

-- Permitir que usuário veja próprio perfil
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (id = auth.uid());

-- Permitir que usuário atualize próprio perfil
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (id = auth.uid());

-- =====================================================
-- PARTE 2: Corrigir políticas de PRODUCT_REQUESTS
-- =====================================================

-- Remover políticas antigas
DROP POLICY IF EXISTS "Users can view product_requests for their tenant" ON public.product_requests;
DROP POLICY IF EXISTS "Workers can insert product_requests" ON public.product_requests;
DROP POLICY IF EXISTS "Owners can update product_requests" ON public.product_requests;
DROP POLICY IF EXISTS "Members can view product_requests" ON public.product_requests;
DROP POLICY IF EXISTS "Members can insert product_requests" ON public.product_requests;

-- Política SELECT: membros do tenant podem ver
CREATE POLICY "Members can view product_requests" ON public.product_requests
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = product_requests.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

-- Política INSERT: membros podem criar
CREATE POLICY "Members can insert product_requests" ON public.product_requests
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = product_requests.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

-- Política UPDATE: owners podem atualizar
CREATE POLICY "Owners can update product_requests" ON public.product_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = product_requests.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo')
        )
    );

-- =====================================================
-- PARTE 3: Corrigir políticas de SERVICE_VISITS
-- =====================================================

-- Remover políticas antigas
DROP POLICY IF EXISTS "Owners can view all visits in their tenant" ON public.service_visits;
DROP POLICY IF EXISTS "Owners can update visits in their tenant" ON public.service_visits;
DROP POLICY IF EXISTS "Members can view service_visits" ON public.service_visits;
DROP POLICY IF EXISTS "Workers can insert service_visits" ON public.service_visits;
DROP POLICY IF EXISTS "Owners can update service_visits" ON public.service_visits;

-- Política SELECT: membros do tenant podem ver
CREATE POLICY "Members can view service_visits" ON public.service_visits
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = service_visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

-- Política INSERT: workers podem inserir
CREATE POLICY "Workers can insert service_visits" ON public.service_visits
    FOR INSERT WITH CHECK (
        auth.uid() = worker_id
        OR EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = service_visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

-- Política UPDATE: owners podem atualizar
CREATE POLICY "Owners can update service_visits" ON public.service_visits
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = service_visits.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo')
        )
    );

-- =====================================================
-- PARTE 4: Corrigir políticas de TENANTS para UPDATE
-- =====================================================

-- Permitir que owners atualizem seu tenant (logo, cover, etc)
DROP POLICY IF EXISTS "Owners can update own tenant" ON public.tenants;
CREATE POLICY "Owners can update own tenant" ON public.tenants
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = tenants.id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo', 'superadmin')
        )
    );

-- =====================================================
-- PARTE 5: Corrigir políticas de VISITS
-- =====================================================

-- Remover políticas antigas
DROP POLICY IF EXISTS "Users can view visits for their tenant" ON public.visits;
DROP POLICY IF EXISTS "Workers can insert visits" ON public.visits;
DROP POLICY IF EXISTS "Owners can update visits" ON public.visits;
DROP POLICY IF EXISTS "Members can view visits" ON public.visits;
DROP POLICY IF EXISTS "Members can insert visits" ON public.visits;

-- Política SELECT: membros do tenant podem ver
CREATE POLICY "Members can view visits" ON public.visits
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

-- Política INSERT: membros podem inserir
CREATE POLICY "Members can insert visits" ON public.visits
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

-- Política UPDATE: owners podem atualizar
CREATE POLICY "Owners can update visits" ON public.visits
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = visits.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo')
        )
    );

-- =====================================================
-- PARTE 6: Recria VIEW client_visits com user_id
-- =====================================================

-- Dropar view existente
DROP VIEW IF EXISTS public.client_visits;

-- Recriar view com user_id
CREATE OR REPLACE VIEW public.client_visits 
WITH (security_invoker = true)
AS
SELECT 
    id,
    client_id,
    user_id,
    tenant_id,
    date,
    description as notes,
    ph,
    chlorine,
    alkalinity,
    products_used,
    image_url,
    photo_url,
    created_at
FROM public.visits;

-- =====================================================
-- PARTE 7: Corrigir políticas de CLIENTS para workers
-- =====================================================

-- Primeiro, garantir que a coluna worker_id existe
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS worker_id UUID REFERENCES auth.users(id);

-- Garantir colunas financeiras
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS last_payment_date DATE;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS payment_due_date INTEGER DEFAULT 10;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS service_value NUMERIC DEFAULT 0;

-- Remover políticas antigas
DROP POLICY IF EXISTS "Owners can manage all clients in their tenant" ON public.clients;
DROP POLICY IF EXISTS "Workers can view assigned clients" ON public.clients;
DROP POLICY IF EXISTS "Workers can update assigned clients" ON public.clients;
DROP POLICY IF EXISTS "Users can view clients in their tenant" ON public.clients;
DROP POLICY IF EXISTS "Users can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Users can update clients" ON public.clients;
DROP POLICY IF EXISTS "Users can delete clients" ON public.clients;

-- Remover mais policies que podem existir
DROP POLICY IF EXISTS "Owners can view all clients" ON public.clients;
DROP POLICY IF EXISTS "Owners can insert clients" ON public.clients;
DROP POLICY IF EXISTS "Owners can update all clients" ON public.clients;
DROP POLICY IF EXISTS "Owners can delete clients" ON public.clients;

-- Política SELECT para owners/solos: ver todos os clientes do tenant
CREATE POLICY "Owners can view all clients" ON public.clients
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = clients.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo', 'superadmin')
        )
    );

-- Política SELECT para workers: ver APENAS clientes atribuídos a eles
-- Workers NÃO veem clientes sem worker_id (apenas owners veem)
CREATE POLICY "Workers can view assigned clients" ON public.clients
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = clients.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role = 'worker'
        )
        AND worker_id = auth.uid()
    );

-- Política INSERT: owners podem inserir
CREATE POLICY "Owners can insert clients" ON public.clients
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = clients.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo', 'superadmin')
        )
    );

-- Política UPDATE: owners podem atualizar qualquer cliente
CREATE POLICY "Owners can update all clients" ON public.clients
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = clients.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo', 'superadmin')
        )
    );

-- Política DELETE: owners podem deletar
CREATE POLICY "Owners can delete clients" ON public.clients
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = clients.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo', 'superadmin')
        )
    );

-- =====================================================
-- INSTRUÇÕES:
-- 1. Execute este SQL no Supabase SQL Editor
-- 2. Isso corrige:
--    - Workers vendo clientes de outros workers
--    - Fotos/relatórios não sendo salvos
--    - Imagens do Owner não salvando
--    - Erros 400 nas consultas
-- =====================================================

-- =====================================================
-- PARTE 8: TRIGGER para sincronizar visits -> service_visits
-- Este trigger copia automaticamente cada nova visita para
-- a tabela service_visits que o Owner usa para ver relatórios
-- =====================================================

-- Primeiro, garantir que service_visits tem a coluna photo_url
ALTER TABLE public.service_visits ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- Criar/Atualizar função de sincronização
CREATE OR REPLACE FUNCTION public.sync_visit_to_service_visits()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.service_visits (
        tenant_id,
        client_id,
        worker_id,
        visit_date,
        status,
        details,
        visit_id,
        photo_url
    ) VALUES (
        NEW.tenant_id,
        NEW.client_id,
        NEW.user_id,
        NEW.date,
        'pending_review',
        jsonb_build_object(
            'ph', NEW.ph,
            'chlorine', NEW.chlorine,
            'alkalinity', NEW.alkalinity,
            'notes', NEW.description,
            'products_used', NEW.products_used,
            'image_url', NEW.image_url,
            'checklist', NEW.checklist,
            'water_condition', NEW.water_condition,
            'departure_time', NEW.departure_time
        ),
        NEW.id,
        NEW.photo_url
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Remover trigger antigo e criar novo
DROP TRIGGER IF EXISTS trigger_sync_visit ON public.visits;
CREATE TRIGGER trigger_sync_visit
AFTER INSERT ON public.visits
FOR EACH ROW
EXECUTE FUNCTION public.sync_visit_to_service_visits();

-- =====================================================
-- PARTE 9: Sincronizar visitas existentes que não foram copiadas
-- =====================================================

-- Inserir visitas que ainda não existem em service_visits
INSERT INTO public.service_visits (
    tenant_id,
    client_id,
    worker_id,
    visit_date,
    status,
    details,
    visit_id,
    photo_url
)
SELECT 
    v.tenant_id,
    v.client_id,
    v.user_id,
    v.date,
    'pending_review',
    jsonb_build_object(
        'ph', v.ph,
        'chlorine', v.chlorine,
        'alkalinity', v.alkalinity,
        'notes', v.description,
        'products_used', v.products_used,
        'image_url', v.image_url,
        'checklist', v.checklist,
        'water_condition', v.water_condition,
        'departure_time', v.departure_time
    ),
    v.id,
    v.photo_url
FROM public.visits v
WHERE NOT EXISTS (
    SELECT 1 FROM public.service_visits sv WHERE sv.visit_id = v.id
)
AND v.created_at >= NOW() - INTERVAL '30 days';

-- =====================================================
-- FIM DO SCRIPT
-- =====================================================

-- =====================================================
-- PARTE 10: CORRIGIR FOREIGN KEYS PARA PERMITIR DELETE
-- O erro 409 ao deletar cliente acontece porque há registros
-- em outras tabelas (visits, product_requests, etc) referenciando
-- =====================================================

-- Modificar foreign keys para ON DELETE CASCADE ou SET NULL
-- Isso permite deletar clientes mesmo que tenham registros relacionados

-- Visitas: deletar visitas quando cliente for deletado
ALTER TABLE public.visits 
DROP CONSTRAINT IF EXISTS visits_client_id_fkey;

ALTER TABLE public.visits 
ADD CONSTRAINT visits_client_id_fkey 
FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;

-- Service Visits: deletar quando cliente for deletado
ALTER TABLE public.service_visits 
DROP CONSTRAINT IF EXISTS service_visits_client_id_fkey;

ALTER TABLE public.service_visits 
ADD CONSTRAINT service_visits_client_id_fkey 
FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;

-- Product Requests: deletar quando cliente for deletado
ALTER TABLE public.product_requests 
DROP CONSTRAINT IF EXISTS product_requests_client_id_fkey;

ALTER TABLE public.product_requests 
ADD CONSTRAINT product_requests_client_id_fkey 
FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;

-- Daily Route Orders: permitir deletar (não tem client_id direto, mas verificar)
-- Temporary Reschedules: deletar quando cliente for deletado
ALTER TABLE public.temporary_reschedules 
DROP CONSTRAINT IF EXISTS temporary_reschedules_client_id_fkey;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'temporary_reschedules') THEN
        ALTER TABLE public.temporary_reschedules 
        ADD CONSTRAINT temporary_reschedules_client_id_fkey 
        FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
    END IF;
END $$;

-- =====================================================
-- PARTE 11: QUERIES DE DEBUG (execute separadamente para verificar)
-- =====================================================

-- Verificar membros do seu tenant e suas roles:
-- SELECT tm.*, p.email, p.name 
-- FROM tenant_members tm
-- JOIN profiles p ON p.id = tm.user_id
-- WHERE tm.tenant_id = 'SEU_TENANT_ID';

-- Verificar clientes e seus worker_ids:
-- SELECT id, name, worker_id 
-- FROM clients 
-- WHERE tenant_id = 'SEU_TENANT_ID';

-- Verificar políticas ativas na tabela clients:
-- SELECT policyname, cmd, qual 
-- FROM pg_policies 
-- WHERE tablename = 'clients';

-- Testar se você consegue atribuir um cliente (substitua os valores):
-- UPDATE clients SET worker_id = 'UUID_DO_WORKER' WHERE id = 'UUID_DO_CLIENTE';

-- =====================================================
-- FIM DO DEBUG
-- =====================================================
