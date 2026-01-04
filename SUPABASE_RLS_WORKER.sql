-- Add worker_id to clients table if it doesn't exist
ALTER TABLE clients ADD COLUMN IF NOT EXISTS worker_id UUID REFERENCES auth.users(id);

-- Enable RLS on clients table (if not already enabled)
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts (optional, be careful in production)
-- DROP POLICY IF EXISTS "Users can view clients in their tenant" ON clients;

-- Policy for Owners/Admins: Can view/edit all clients in their tenant
CREATE POLICY "Owners can manage all clients in their tenant"
ON clients
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM tenant_members
    WHERE tenant_members.tenant_id = clients.tenant_id
    AND tenant_members.user_id = auth.uid()
    AND tenant_members.role IN ('owner', 'superadmin')
  )
);

-- Policy for Workers: Can only view clients assigned to them
CREATE POLICY "Workers can view assigned clients"
ON clients
FOR SELECT
USING (
  worker_id = auth.uid()
);

-- Policy for Workers: Can update assigned clients (e.g. status, notes) - Optional, depending on requirements
-- For now, maybe they can only view. If they need to update visits, that's a separate table usually.
-- But if they need to update client details, enable this:
CREATE POLICY "Workers can update assigned clients"
ON clients
FOR UPDATE
USING (
  worker_id = auth.uid()
);
