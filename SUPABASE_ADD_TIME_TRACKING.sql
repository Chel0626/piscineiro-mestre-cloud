-- SUPABASE_ADD_TIME_TRACKING.sql
-- Tabela para registro de ponto (Clock-In/Clock-Out) com geolocalização

CREATE TYPE public.time_entry_type AS ENUM ('clock_in', 'clock_out');

CREATE TABLE IF NOT EXISTS public.time_entries (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) NOT NULL,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    type public.time_entry_type NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    accuracy DOUBLE PRECISION,
    device_info JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
CREATE POLICY "Users can view their own time entries"
    ON public.time_entries FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Owners can view their employees' time entries"
    ON public.time_entries FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.tenant_members
            WHERE tenant_members.tenant_id = time_entries.tenant_id
            AND tenant_members.user_id = auth.uid()
            AND tenant_members.role = 'owner'
        )
    );

CREATE POLICY "Users can create their own time entries"
    ON public.time_entries FOR INSERT
    WITH CHECK (auth.uid() = user_id);
