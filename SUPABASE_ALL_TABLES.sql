-- SUPABASE_ALL_TABLES.sql
-- Consolidação de criação/alteração de tabelas, enums, views, funções e triggers

-- ENUMS
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'invoice_status') THEN
        CREATE TYPE public.invoice_status AS ENUM ('pending', 'paid', 'overdue', 'cancelled');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'visit_status') THEN
        CREATE TYPE public.visit_status AS ENUM ('pending_review', 'approved', 'rejected');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
        CREATE TYPE public.app_role AS ENUM ('owner', 'worker', 'solo', 'superadmin');
    END IF;
END $$;

-- TABELAS PRINCIPAIS

-- 0. Tabelas Base (Multi-tenant)
CREATE TABLE IF NOT EXISTS public.tenants (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    type TEXT DEFAULT 'business',
    logo_url TEXT,
    cover_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    name TEXT,
    account_type TEXT,
    company_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tenant_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    role public.app_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE (tenant_id, user_id)
);

-- 1. Clientes (Mensalistas)
CREATE TABLE IF NOT EXISTS public.clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    worker_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id), -- Referência legada
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garantir colunas em clients
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS contract_start_date DATE;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS service_value NUMERIC DEFAULT 0;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS visit_frequency TEXT DEFAULT 'weekly';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS visit_day TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS visit_days TEXT[];
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'residential';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS pool_volume NUMERIC DEFAULT 0;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS filter_model TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS filter_sand_kg NUMERIC;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS last_sand_change DATE;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS next_sand_change DATE;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS neighborhood TEXT;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS coordinates JSONB;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS last_payment_date DATE;
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending';
ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS payment_due_date INTEGER DEFAULT 10;

-- 2. Clientes Avulsos (Serviços Esporádicos)
CREATE TABLE IF NOT EXISTS public.ad_hoc_clients (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    phone TEXT,
    address TEXT,
    service_type TEXT,
    service_value NUMERIC DEFAULT 0,
    service_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    month TEXT, -- YYYY-MM
    ph NUMERIC,
    chlorine NUMERIC,
    alkalinity NUMERIC,
    service_description TEXT,
    details JSONB,
    status TEXT DEFAULT 'pending', 
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Visitas (Historial de Manutenção)
CREATE TABLE IF NOT EXISTS public.visits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Garantir colunas em visits
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS water_condition TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS ph NUMERIC;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS chlorine NUMERIC;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS alkalinity NUMERIC;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS chlorine_type TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS days_until_next INTEGER;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS products_used TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS checklist TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS products_to_request TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS departure_time TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS notes TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS status public.visit_status DEFAULT 'pending_review';
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS review_notes TEXT;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.visits ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id);

-- 4. Faturas/Financeiro
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
    ad_hoc_client_id UUID REFERENCES public.ad_hoc_clients(id) ON DELETE SET NULL,
    amount NUMERIC NOT NULL,
    status public.invoice_status DEFAULT 'pending',
    due_date DATE NOT NULL,
    paid_at TIMESTAMP WITH TIME ZONE,
    period_start DATE,
    period_end DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Pedidos de Produtos
CREATE TABLE IF NOT EXISTS public.product_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
    client_name TEXT,
    client_phone TEXT,
    user_id UUID REFERENCES auth.users(id),
    products TEXT[],
    status TEXT DEFAULT 'pending',
    request_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL,
    approval_date TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    notes TEXT
);

-- 6. Reagendamentos Temporários
CREATE TABLE IF NOT EXISTS public.temporary_reschedules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    original_day TEXT,
    new_day TEXT
);

-- Garantir colunas em tabelas de suporte
ALTER TABLE public.product_requests ADD COLUMN IF NOT EXISTS visit_id UUID REFERENCES public.visits(id) ON DELETE SET NULL;
ALTER TABLE public.temporary_reschedules ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id);

-- VIEWS
DROP VIEW IF EXISTS public.client_visits;
CREATE OR REPLACE VIEW public.client_visits 
WITH (security_invoker = true)
AS
SELECT 
    v.id,
    v.client_id,
    c.name as client_name,
    c.phone as client_phone,
    v.user_id as worker_id,
    v.tenant_id,
    v.date,
    v.description as notes,
    v.water_condition,
    v.ph,
    v.chlorine,
    v.alkalinity,
    v.chlorine_type,
    v.days_until_next,
    v.products_used,
    v.checklist,
    v.products_to_request,
    v.image_url,
    v.photo_url,
    v.status,
    v.review_notes,
    v.reviewed_at,
    v.reviewed_by,
    v.created_at
FROM public.visits v
LEFT JOIN public.clients c ON v.client_id = c.id;

-- FUNÇÕES AUXILIARES

-- Atualizar status de pagamento no cliente quando uma fatura é paga
CREATE OR REPLACE FUNCTION public.handle_invoice_payment()
RETURNS TRIGGER AS $$
BEGIN
    IF (NEW.status = 'paid' AND OLD.status != 'paid') THEN
        IF NEW.client_id IS NOT NULL THEN
            UPDATE public.clients 
            SET last_payment_date = NEW.paid_at::date,
                payment_status = 'paid'
            WHERE id = NEW.client_id;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_update_client_payment ON public.invoices;
CREATE TRIGGER trigger_update_client_payment
AFTER UPDATE ON public.invoices
FOR EACH ROW
WHEN (NEW.status = 'paid' AND OLD.status != 'paid')
EXECUTE FUNCTION public.handle_invoice_payment();

-- Trigger para criação automática de Perfil e Tenant ao registrar usuário
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_tenant_id UUID;
  user_role TEXT;
  acc_type TEXT;
  company_name TEXT;
  display_name TEXT;
BEGIN
  -- Ler metadados
  acc_type := COALESCE(new.raw_user_meta_data->>'account_type', 'company');
  company_name := new.raw_user_meta_data->>'company_name';
  display_name := COALESCE(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1));
  
  -- Define a role baseada no tipo de conta
  IF acc_type = 'solo' THEN
    user_role := 'solo';
  ELSIF acc_type = 'worker' THEN
    user_role := 'worker';
  ELSE
    user_role := 'owner';
  END IF;

  -- 1. Criar Perfil
  INSERT INTO public.profiles (id, email, name, account_type, company_name)
  VALUES (
    new.id, 
    new.email, 
    display_name,
    acc_type,
    company_name
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    name = EXCLUDED.name,
    account_type = EXCLUDED.account_type,
    company_name = EXCLUDED.company_name;

  -- 2. Criar Tenant (apenas se não for worker - workers entram em tenants existentes)
  IF acc_type != 'worker' THEN
    -- Verificar se o usuário já tem uma membership
    IF NOT EXISTS (SELECT 1 FROM public.tenant_members WHERE user_id = new.id) THEN
      INSERT INTO public.tenants (name, slug, type)
      VALUES (
        COALESCE(company_name, display_name || ' Workspace'), 
        lower(regexp_replace(COALESCE(company_name, display_name), '\s+', '-', 'g')) || '-' || substr(md5(random()::text), 1, 6),
        CASE WHEN acc_type = 'solo' THEN 'personal' ELSE 'business' END
      )
      RETURNING id INTO new_tenant_id;

      -- 3. Vincular Usuário ao Tenant
      INSERT INTO public.tenant_members (tenant_id, user_id, role)
      VALUES (new_tenant_id, new.id, user_role::public.app_role);
    END IF;
  END IF;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Reiniciar o trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Limpeza de tabelas legadas (OPCIONAL - CUIDADO)
-- DROP TABLE IF EXISTS public.service_visits;
