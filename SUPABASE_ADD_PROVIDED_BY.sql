-- Add provided_by column to product_requests
ALTER TABLE public.product_requests ADD COLUMN IF NOT EXISTS provided_by TEXT;

-- Update existing records if needed (default to 'cliente' or leave null)
-- UPDATE public.product_requests SET provided_by = 'cliente' WHERE provided_by IS NULL;
