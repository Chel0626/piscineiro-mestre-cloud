-- Script para verificar e corrigir a tabela product_requests
-- Execute no SQL Editor do Supabase

-- 1. Verificar estrutura da tabela
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'product_requests'
ORDER BY ordinal_position;

-- 2. Verificar se a tabela existe
SELECT EXISTS (
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'product_requests'
);

-- 3. Verificar políticas RLS atuais
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'product_requests';

-- 4. Se a tabela não existir ou faltar colunas, criar/ajustar:
/*
CREATE TABLE IF NOT EXISTS public.product_requests (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id uuid REFERENCES auth.users(id),
    client_id uuid,
    client_name text,
    client_phone text,
    products jsonb DEFAULT '[]'::jsonb,
    status text DEFAULT 'pending',
    notes text,
    approval_date timestamp with time zone,
    request_date timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now()
);

-- Adicionar coluna request_date se não existir
ALTER TABLE public.product_requests 
ADD COLUMN IF NOT EXISTS request_date timestamp with time zone DEFAULT now();

-- Habilitar RLS
ALTER TABLE public.product_requests ENABLE ROW LEVEL SECURITY;

-- Criar políticas limpas
DROP POLICY IF EXISTS "tenant_product_requests_select" ON product_requests;
DROP POLICY IF EXISTS "tenant_product_requests_all" ON product_requests;

CREATE POLICY "tenant_product_requests_select"
ON product_requests FOR SELECT
USING (tenant_id IN (SELECT get_my_tenant_ids()));

CREATE POLICY "tenant_product_requests_all"
ON product_requests FOR ALL
USING (tenant_id IN (SELECT get_my_tenant_ids()));
*/
