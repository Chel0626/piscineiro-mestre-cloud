-- ===============================================
-- VERIFICA E ADICIONA COLUNAS NA TABELA TENANTS
-- ===============================================
-- Execute este script no SQL Editor do Supabase

-- 1. Verificar estrutura atual da tabela 'tenants'
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name='tenants' 
  AND table_schema='public'
ORDER BY ordinal_position;

-- ===============================================
-- ADICIONAR COLUNAS SE NÃO EXISTIREM
-- ===============================================

-- Adicionar coluna 'name' (nome da empresa)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='name'
  ) THEN
    ALTER TABLE tenants ADD COLUMN name VARCHAR(255);
  END IF;
END $$;

-- Adicionar coluna 'phone' (telefone de contato)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='phone'
  ) THEN
    ALTER TABLE tenants ADD COLUMN phone VARCHAR(20);
  END IF;
END $$;

-- Adicionar coluna 'email' (email de contato)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='email'
  ) THEN
    ALTER TABLE tenants ADD COLUMN email VARCHAR(255);
  END IF;
END $$;

-- Adicionar coluna 'address' (endereço)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='address'
  ) THEN
    ALTER TABLE tenants ADD COLUMN address TEXT;
  END IF;
END $$;

-- Adicionar coluna 'logo_url' (URL da logo)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='logo_url'
  ) THEN
    ALTER TABLE tenants ADD COLUMN logo_url VARCHAR(500);
  END IF;
END $$;

-- Adicionar coluna 'cover_url' (URL da imagem de capa)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='tenants' AND column_name='cover_url'
  ) THEN
    ALTER TABLE tenants ADD COLUMN cover_url VARCHAR(500);
  END IF;
END $$;

-- ===============================================
-- VERIFICAR RESULTADO FINAL
-- ===============================================
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name='tenants' 
  AND table_schema='public'
ORDER BY ordinal_position;

-- Verificar se as colunas existem
SELECT 
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='name') as has_name,
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='phone') as has_phone,
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='email') as has_email,
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='address') as has_address,
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='logo_url') as has_logo_url,
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_name='tenants' AND column_name='cover_url') as has_cover_url;
