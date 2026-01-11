-- Script to fix relationships for product_requests table to allow Supabase joins
-- Run this in your Supabase SQL Editor

-- 1. Fix user_id relationship to point to public.profiles instead of auth.users
-- This allows .select('*, profiles:user_id(name)') to work
DO $$
DECLARE
    fk_name text;
BEGIN
    -- Find existing FK on user_id
    SELECT constraint_name INTO fk_name
    FROM information_schema.key_column_usage
    WHERE table_schema = 'public'
    AND table_name = 'product_requests'
    AND column_name = 'user_id'
    AND position_in_unique_constraint IS NOT NULL;

    -- Drop it if it exists
    IF fk_name IS NOT NULL THEN
        EXECUTE 'ALTER TABLE public.product_requests DROP CONSTRAINT ' || fk_name;
    END IF;

    -- Add new FK to profiles
    ALTER TABLE public.product_requests
    ADD CONSTRAINT product_requests_user_id_fkey_profiles
    FOREIGN KEY (user_id)
    REFERENCES public.profiles(id)
    ON DELETE SET NULL;
END $$;

-- 2. Ensure client_id relationship exists
-- This allows .select('*, clients(name, ...)') to work
DO $$
DECLARE
    fk_name text;
BEGIN
    -- Check if FK exists
    SELECT constraint_name INTO fk_name
    FROM information_schema.key_column_usage
    WHERE table_schema = 'public'
    AND table_name = 'product_requests'
    AND column_name = 'client_id'
    AND position_in_unique_constraint IS NOT NULL;

    -- If not exists, add it
    IF fk_name IS NULL THEN
        ALTER TABLE public.product_requests
        ADD CONSTRAINT product_requests_client_id_fkey
        FOREIGN KEY (client_id)
        REFERENCES public.clients(id)
        ON DELETE SET NULL;
    END IF;
END $$;

-- 3. Verify policies just in case
ALTER TABLE public.product_requests ENABLE ROW LEVEL SECURITY;

-- Ensure tenant access policy exists (simplified check)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'product_requests' 
        AND policyname = 'Tenant members can view product_requests'
    ) THEN
        CREATE POLICY "Tenant members can view product_requests" ON public.product_requests
        FOR SELECT USING (
            tenant_id IN (
                SELECT tenant_id FROM public.tenant_members WHERE user_id = auth.uid()
            )
        );
    END IF;
END $$;
