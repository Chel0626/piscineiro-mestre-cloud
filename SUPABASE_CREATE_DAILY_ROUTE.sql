-- =============================================================================
-- 1. CREATE HELPER FUNCTIONS (if they don't exist)
-- =============================================================================

-- Helper function to check if user is superadmin
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.tenant_members
    WHERE user_id = auth.uid() AND role = 'superadmin'
  );
$$ LANGUAGE sql SECURITY DEFINER;

-- Helper function to get user's role in a specific tenant
CREATE OR REPLACE FUNCTION public.get_user_role(target_tenant_id uuid)
RETURNS text AS $$
  SELECT role::text FROM public.tenant_members
  WHERE user_id = auth.uid() AND tenant_id = target_tenant_id
  LIMIT 1;
$$ LANGUAGE sql STABLE;

-- =============================================================================
-- 2. CREATE DAILY_ROUTE_ORDERS TABLE
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.daily_route_orders (
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  date date NOT NULL,
  client_order jsonb,
  temporary_clients jsonb,
  created_at timestamp WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  PRIMARY KEY (user_id, date)
);

-- Enable RLS
ALTER TABLE public.daily_route_orders ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 3. CREATE RLS POLICIES
-- =============================================================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Superadmin full access routes" ON public.daily_route_orders;
DROP POLICY IF EXISTS "Owner/Solo manage tenant routes" ON public.daily_route_orders;
DROP POLICY IF EXISTS "Worker view own routes" ON public.daily_route_orders;
DROP POLICY IF EXISTS "Worker update own routes" ON public.daily_route_orders;
DROP POLICY IF EXISTS "Users can manage their own route orders" ON public.daily_route_orders;

-- Create simplified policies
-- Allow users to view and manage their own routes
CREATE POLICY "Users can manage their own route orders"
  ON public.daily_route_orders FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Allow superadmin full access
CREATE POLICY "Superadmin full access routes"
  ON public.daily_route_orders FOR ALL
  USING (public.is_superadmin());
