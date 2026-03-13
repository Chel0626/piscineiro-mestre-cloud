-- SUPABASE_ALLOW_WORKER_CREATE_CLIENT.sql
-- Permite que workers criem novos clientes (monthly) no Supabase
-- e garantindo que o worker_id seja preenchido corretamente via app.

-- 1. Remover a política antiga restritiva (se existir)
DROP POLICY IF EXISTS "Members can insert ad-hoc clients" ON public.clients;

-- 2. Criar nova política que permite INSERT para qualquer membro do tenant (incluindo workers)
-- Nota: O app já garante que o serviceValue e paymentDueDate sejam omitidos para workers,
-- e o worker_id seja preenchido com auth.uid().
CREATE POLICY "Members can insert clients"
ON public.clients
FOR INSERT
WITH CHECK (
    public.is_member_of_tenant(tenant_id)
);

-- 3. Garantir que workers possam atualizar clientes que eles mesmos criaram ou que foram atribuídos a eles
DROP POLICY IF EXISTS "Workers can update assigned clients" ON public.clients;
CREATE POLICY "Workers can update assigned clients"
ON public.clients
FOR UPDATE
USING (
    worker_id = auth.uid() OR 
    created_by = auth.uid()
);

-- Nota: Se a coluna created_by não existir, a política acima ainda funcionará para worker_id.
-- Se desejar adicionar created_by para maior segurança:
-- ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) DEFAULT auth.uid();
