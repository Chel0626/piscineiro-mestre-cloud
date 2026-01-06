-- Create temporary_reschedules table
CREATE TABLE IF NOT EXISTS public.temporary_reschedules (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID REFERENCES public.tenants(id),
    client_id UUID REFERENCES public.clients(id),
    user_id UUID REFERENCES auth.users(id),
    client_name TEXT,
    original_day TEXT,
    new_day TEXT
);

-- Enable RLS on temporary_reschedules
ALTER TABLE public.temporary_reschedules ENABLE ROW LEVEL SECURITY;

-- Policies for temporary_reschedules
DROP POLICY IF EXISTS "Users can view temporary_reschedules for their tenant" ON public.temporary_reschedules;
CREATE POLICY "Users can view temporary_reschedules for their tenant" ON public.temporary_reschedules
    FOR SELECT USING (
        auth.uid() IN (
            SELECT user_id FROM public.tenant_members WHERE tenant_id = temporary_reschedules.tenant_id
        )
    );

DROP POLICY IF EXISTS "Workers can insert temporary_reschedules" ON public.temporary_reschedules;
CREATE POLICY "Workers can insert temporary_reschedules" ON public.temporary_reschedules
    FOR INSERT WITH CHECK (
        auth.uid() = user_id
    );

DROP POLICY IF EXISTS "Workers can delete own temporary_reschedules" ON public.temporary_reschedules;
CREATE POLICY "Workers can delete own temporary_reschedules" ON public.temporary_reschedules
    FOR DELETE USING (
        auth.uid() = user_id
    );

DROP POLICY IF EXISTS "Owners can delete temporary_reschedules" ON public.temporary_reschedules;
CREATE POLICY "Owners can delete temporary_reschedules" ON public.temporary_reschedules
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE user_id = auth.uid() 
            AND tenant_id = temporary_reschedules.tenant_id 
            AND role = 'owner'
        )
    );

-- Create product_requests table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.product_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID REFERENCES public.tenants(id),
    client_id UUID REFERENCES public.clients(id),
    user_id UUID REFERENCES auth.users(id),
    client_name TEXT,
    client_phone TEXT,
    products TEXT[], 
    status TEXT DEFAULT 'pending',
    request_date TIMESTAMP WITH TIME ZONE,
    visit_id UUID REFERENCES public.visits(id)
);

-- Enable RLS on product_requests
ALTER TABLE public.product_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view product_requests for their tenant" ON public.product_requests;
CREATE POLICY "Users can view product_requests for their tenant" ON public.product_requests
    FOR SELECT USING (
        auth.uid() IN (
            SELECT user_id FROM public.tenant_members WHERE tenant_id = product_requests.tenant_id
        )
    );

DROP POLICY IF EXISTS "Workers can insert product_requests" ON public.product_requests;
CREATE POLICY "Workers can insert product_requests" ON public.product_requests
    FOR INSERT WITH CHECK (
        auth.uid() = user_id
    );

DROP POLICY IF EXISTS "Owners can update product_requests" ON public.product_requests;
CREATE POLICY "Owners can update product_requests" ON public.product_requests
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE user_id = auth.uid() 
            AND tenant_id = product_requests.tenant_id 
            AND role = 'owner'
        )
    );

-- Fix client_visits view to include tenant_id
CREATE OR REPLACE VIEW public.client_visits 
WITH (security_invoker = true)
AS
SELECT 
    id,
    client_id,
    date,
    description as notes,
    ph,
    chlorine,
    alkalinity,
    products_used,
    image_url,
    created_at,
    tenant_id -- Added tenant_id
FROM public.visits;

-- Ensure visits table has tenant_id (just in case)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'visits' AND column_name = 'tenant_id') THEN
        ALTER TABLE public.visits ADD COLUMN tenant_id UUID REFERENCES public.tenants(id);
    END IF;
END $$;

-- Ensure RLS on visits allows workers to insert
DROP POLICY IF EXISTS "Workers can insert visits" ON public.visits;
CREATE POLICY "Workers can insert visits" ON public.visits
    FOR INSERT WITH CHECK (
        auth.uid() = user_id
    );

-- Ensure RLS on visits allows tenant members to view
DROP POLICY IF EXISTS "Users can view visits for their tenant" ON public.visits;
CREATE POLICY "Users can view visits for their tenant" ON public.visits
    FOR SELECT USING (
        auth.uid() IN (
            SELECT user_id FROM public.tenant_members WHERE tenant_id = visits.tenant_id
        )
    );

-- Create service_visits table if it doesn't exist (for Owner Reports)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_status') THEN
        CREATE TYPE public.report_status AS ENUM ('pending_review', 'sent');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.service_visits (
  id uuid default gen_random_uuid() primary key,
  tenant_id uuid references public.tenants(id),
  client_id uuid references public.clients(id),
  worker_id uuid references auth.users(id),
  status public.report_status default 'pending_review',
  visit_date timestamp with time zone default now(),
  details jsonb default '{}'::jsonb,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now(),
  visit_id uuid references public.visits(id) -- Link to original visit
);

-- Enable RLS on service_visits
ALTER TABLE public.service_visits ENABLE ROW LEVEL SECURITY;

-- Policies for service_visits
DROP POLICY IF EXISTS "Owners can view all visits in their tenant" ON public.service_visits;
CREATE POLICY "Owners can view all visits in their tenant" ON public.service_visits
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members
            WHERE user_id = auth.uid()
            AND tenant_id = service_visits.tenant_id
            AND role = 'owner'
        )
    );

DROP POLICY IF EXISTS "Owners can update visits in their tenant" ON public.service_visits;
CREATE POLICY "Owners can update visits in their tenant" ON public.service_visits
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members
            WHERE user_id = auth.uid()
            AND tenant_id = service_visits.tenant_id
            AND role = 'owner'
        )
    );

-- Add visit_id column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'service_visits' AND column_name = 'visit_id') THEN
        ALTER TABLE public.service_visits ADD COLUMN visit_id UUID REFERENCES public.visits(id);
    END IF;
END $$;

-- Create Trigger Function to sync visits to service_visits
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
        visit_id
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
            'checklist', NEW.checklist
        ),
        NEW.id
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create Trigger
DROP TRIGGER IF EXISTS trigger_sync_visit ON public.visits;
CREATE TRIGGER trigger_sync_visit
AFTER INSERT ON public.visits
FOR EACH ROW
EXECUTE FUNCTION public.sync_visit_to_service_visits();

-- Add missing columns to product_requests for status tracking
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'product_requests' AND column_name = 'approval_date') THEN
        ALTER TABLE public.product_requests ADD COLUMN approval_date TIMESTAMP WITH TIME ZONE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'product_requests' AND column_name = 'completed_at') THEN
        ALTER TABLE public.product_requests ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'product_requests' AND column_name = 'notes') THEN
        ALTER TABLE public.product_requests ADD COLUMN notes TEXT;
    END IF;
END $$;

-- Update product_requests status enum to include 'completed'
-- Note: We use TEXT for status, so no changes needed for the enum

-- Ensure profiles table exists for joining worker names
-- (Usually handled by Supabase Auth, this is just a safety check)

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_product_requests_tenant_status ON public.product_requests(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_service_visits_tenant_status ON public.service_visits(tenant_id, status);
