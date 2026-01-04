-- Enable RLS on tenant_members
ALTER TABLE tenant_members ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own tenant membership" ON tenant_members;
DROP POLICY IF EXISTS "Owners can view all members in their tenant" ON tenant_members;

-- Allow users to view their own membership (No recursion)
CREATE POLICY "Users can view their own tenant membership"
ON tenant_members
FOR SELECT
USING (user_id = auth.uid());

-- Create a security definer function to check ownership without triggering RLS recursion
CREATE OR REPLACE FUNCTION public.is_owner_of_tenant(check_tenant_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM tenant_members
    WHERE tenant_id = check_tenant_id
    AND user_id = auth.uid()
    AND role = 'owner'
  );
END;
$$;

-- Allow owners to view all members of their tenant using the function
CREATE POLICY "Owners can view all members in their tenant"
ON tenant_members
FOR SELECT
USING (
  public.is_owner_of_tenant(tenant_id)
);
