-- FIX SQL PARA TABELAS DE VISITAS E RELATÓRIOS
-- Execute este script no SQL Editor do Supabase para corrigir o acesso e RLS

-- 1. Habilitar RLS em ambas as tabelas (importante para não ficar 'UNRESTRICTED')
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_visits ENABLE ROW LEVEL SECURITY;

-- 2. Limpar políticas antigas para evitar conflitos
DROP POLICY IF EXISTS "Members can view visits" ON public.visits;
DROP POLICY IF EXISTS "Members can insert visits" ON public.visits;
DROP POLICY IF EXISTS "Owners can update visits" ON public.visits;
DROP POLICY IF EXISTS "Members can view service_visits" ON public.service_visits;
DROP POLICY IF EXISTS "Workers can insert service_visits" ON public.service_visits;
DROP POLICY IF EXISTS "Owners can update service_visits" ON public.service_visits;

-- 3. Criar novas políticas para a tabela 'visits' (usada pelo PWA e Owner)
CREATE POLICY "Members can view visits" ON public.visits
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Members can insert visits" ON public.visits
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Owners can update visits" ON public.visits
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = visits.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role IN ('owner', 'solo')
        )
    );

-- 4. Criar políticas espelhadas para 'service_visits' (caso seja usada)
CREATE POLICY "Members can view service_visits" ON public.service_visits
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = service_visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

CREATE POLICY "Workers can insert service_visits" ON public.service_visits
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE tenant_members.tenant_id = service_visits.tenant_id
            AND tenant_members.user_id = auth.uid()
        )
    );

-- 5. CORREÇÃO DE DADOS: Atualizar visitas que ficaram sem status para 'pending_review'
-- Isso fará com que relatórios antigos que não apareciam passem a aparecer no Owner
UPDATE public.visits 
SET status = 'pending_review' 
WHERE status IS NULL;

-- 6. CORREÇÃO DE RELACIONAMENTO: Garantir que visits.user_id aponte para profiles para permitir JOIN
-- Primeiro removemos a FK antiga se existir (geralmente aponta para auth.users)
ALTER TABLE public.visits DROP CONSTRAINT IF EXISTS visits_user_id_fkey;

-- Adicionamos a nova FK apontando para public.profiles
ALTER TABLE public.visits 
ADD CONSTRAINT visits_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;

-- 7. Garantir que as tabelas tenham a coluna tenant_id configurada corretamente (opcional mas recomendado)
-- COMMENT ON TABLE public.visits IS 'Tabela de relatórios de visitas de manutenção';
