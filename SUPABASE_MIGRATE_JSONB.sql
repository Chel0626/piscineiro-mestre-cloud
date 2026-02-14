-- Convert products from TEXT[] to JSONB in product_requests table
-- This migration converts existing text array data into a JSONB array of objects
-- Structure: [{"id": "product-id", "name": "Product Name", "quantity": 1}]

DO $$ 
BEGIN
    -- Check current type
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'product_requests' 
        AND column_name = 'products' 
        AND data_type = 'ARRAY'
    ) THEN
        -- Temporary column to hold converted data
        ALTER TABLE public.product_requests ADD COLUMN products_jsonb JSONB DEFAULT '[]'::jsonb;

        -- Migrar dados existentes de TEXT[] para JSONB
        -- Tentamos parsear o formato "Nome (Qtd)" se possível, senão usamos o texto puro
        UPDATE public.product_requests
        SET products_jsonb = (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', CASE 
                        WHEN p ~ '\((\d+)\)$' THEN trim(regexp_replace(p, '\s*\((\d+)\)$', ''))
                        ELSE p 
                    END,
                    'name', CASE 
                        WHEN p ~ '\((\d+)\)$' THEN trim(regexp_replace(p, '\s*\((\d+)\)$', ''))
                        ELSE p 
                    END,
                    'quantity', CASE 
                        WHEN p ~ '\((\d+)\)$' THEN (regexp_match(p, '\((\d+)\)$'))[1]::int
                        ELSE 1 
                    END
                )
            )
            FROM unnest(products) AS p
        )
        WHERE products IS NOT NULL AND array_length(products, 1) > 0;

        -- Trocar colunas
        ALTER TABLE public.product_requests DROP COLUMN products;
        ALTER TABLE public.product_requests RENAME COLUMN products_jsonb TO products;
    END IF;
END $$;
