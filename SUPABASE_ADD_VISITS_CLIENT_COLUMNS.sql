-- Adiciona as colunas client_name e client_phone na tabela visits, se não existirem
ALTER TABLE visits 
ADD COLUMN IF NOT EXISTS client_name TEXT,
ADD COLUMN IF NOT EXISTS client_phone TEXT;
