-- Handle existing client_visits if it is a table
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' 
        AND c.relname = 'client_visits' 
        AND c.relkind = 'r' -- 'r' means ordinary table
    ) THEN
        ALTER TABLE public.client_visits RENAME TO client_visits_backup;
    END IF;
END $$;

-- Create visits table if it doesn't exist (used by PWA)
CREATE TABLE IF NOT EXISTS public.visits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    tenant_id UUID REFERENCES public.tenants(id),
    client_id UUID REFERENCES public.clients(id),
    user_id UUID REFERENCES auth.users(id),
    date TIMESTAMP WITH TIME ZONE,
    water_condition TEXT,
    ph NUMERIC,
    chlorine NUMERIC,
    alkalinity NUMERIC,
    chlorine_type TEXT,
    days_until_next INTEGER,
    products_used TEXT,
    checklist TEXT,
    products_to_request TEXT,
    description TEXT,
    departure_time TEXT,
    image_url TEXT,
    notes TEXT
);

-- Enable RLS on visits
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;

-- Policies for visits
DROP POLICY IF EXISTS "Users can view visits for their tenant" ON public.visits;
CREATE POLICY "Users can view visits for their tenant" ON public.visits
    FOR SELECT USING (
        auth.uid() IN (
            SELECT user_id FROM public.tenant_members WHERE tenant_id = visits.tenant_id
        )
    );

DROP POLICY IF EXISTS "Workers can insert visits" ON public.visits;
CREATE POLICY "Workers can insert visits" ON public.visits
    FOR INSERT WITH CHECK (
        auth.uid() = user_id
    );

DROP POLICY IF EXISTS "Owners can update visits" ON public.visits;
CREATE POLICY "Owners can update visits" ON public.visits
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members 
            WHERE user_id = auth.uid() 
            AND tenant_id = visits.tenant_id 
            AND role = 'owner'
        )
    );

-- Ensure clients table has pool_volume
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'clients' AND column_name = 'pool_volume') THEN
        ALTER TABLE public.clients ADD COLUMN pool_volume NUMERIC DEFAULT 0;
    END IF;
END $$;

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

-- Create view client_visits for compatibility if Owner app uses it
-- Now that we renamed the table (if it existed), we can create the view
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
    created_at
FROM public.visits;

