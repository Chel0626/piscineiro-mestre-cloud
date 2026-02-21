-- Fix treatment type persistence and peroxide counter
-- Run this in the Supabase SQL Editor

-- 1. Add chlorine_type column to clients table
ALTER TABLE public.clients 
ADD COLUMN IF NOT EXISTS chlorine_type TEXT;

-- 2. Add chlorine_type column to ad_hoc_clients table
ALTER TABLE public.ad_hoc_clients 
ADD COLUMN IF NOT EXISTS chlorine_type TEXT;

-- 3. Update existing records if possible (optional)
-- You can manually set some if needed, but the app will now do it automatically.
