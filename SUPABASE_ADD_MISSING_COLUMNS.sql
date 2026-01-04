-- Add missing columns to clients table
ALTER TABLE clients 
ADD COLUMN IF NOT EXISTS contract_start_date DATE,
ADD COLUMN IF NOT EXISTS filter_model TEXT,
ADD COLUMN IF NOT EXISTS service_value NUMERIC DEFAULT 0;

-- Add tenant_id to product_requests table if it's missing
ALTER TABLE product_requests 
ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id);

-- Enable RLS on product_requests if not enabled
ALTER TABLE product_requests ENABLE ROW LEVEL SECURITY;

-- Add policy for product_requests if it doesn't exist (checking existence is hard in raw SQL without plpgsql, so we'll just try to create it and ignore error or user can run it)
-- Better: simple policy creation
CREATE POLICY "Users can view their tenant's product requests" ON product_requests
    FOR SELECT
    USING (tenant_id IN (
        SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()
    ));

CREATE POLICY "Users can insert product requests for their tenant" ON product_requests
    FOR INSERT
    WITH CHECK (tenant_id IN (
        SELECT tenant_id FROM tenant_members WHERE user_id = auth.uid()
    ));
