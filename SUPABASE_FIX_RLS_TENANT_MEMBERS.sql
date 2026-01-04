-- Enable RLS on tenant_members
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;

-- Allow users to view their own membership
CREATE POLICY "Users can view their own tenant membership"
ON tenant_members
FOR SELECT
USING (user_id = auth.uid());

-- Allow owners to view all members of their tenant
CREATE POLICY "Owners can view all members in their tenant"
ON tenant_members
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tenant_members AS tm
    WHERE tm.tenant_id = tenant_members.tenant_id
    AND tm.user_id = auth.uid()
    AND tm.role = 'owner'
  )
);
