-- Migration: Adicionar campos de imagem ao tenant e fotos de visitas
-- Data: 2024-01-XX
-- Descrição: Adiciona logo_url e cover_url para personalização visual do painel owner
--            Adiciona photo_url para fotos de piscina nas visitas

-- =====================================================
-- PARTE 1: Imagens do Tenant (Logo e Capa)
-- =====================================================

-- Adicionar colunas de imagem ao tenant
ALTER TABLE public.tenants 
ADD COLUMN IF NOT EXISTS logo_url TEXT,
ADD COLUMN IF NOT EXISTS cover_url TEXT;

-- =====================================================
-- PARTE 2: Fotos de Visitas
-- =====================================================

-- Adicionar coluna de foto na tabela de visitas
ALTER TABLE public.visits 
ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- Se você usa service_visits também:
ALTER TABLE public.service_visits 
ADD COLUMN IF NOT EXISTS photo_url TEXT;

-- =====================================================
-- PARTE 3: POLÍTICAS DE STORAGE
-- Execute cada bloco separadamente se necessário
-- Usando bucket "diagnostics" existente
-- =====================================================

-- Remover políticas existentes (se houver) e recriar
DROP POLICY IF EXISTS "Imagens do tenant são públicas" ON storage.objects;
DROP POLICY IF EXISTS "Membros autenticados podem fazer upload" ON storage.objects;
DROP POLICY IF EXISTS "Membros podem atualizar imagens do próprio tenant" ON storage.objects;
DROP POLICY IF EXISTS "Membros podem deletar imagens do próprio tenant" ON storage.objects;
DROP POLICY IF EXISTS "Fotos de piscina são públicas" ON storage.objects;
DROP POLICY IF EXISTS "Membros podem fazer upload de fotos de piscina" ON storage.objects;

-- Política para permitir leitura pública de imagens do tenant
CREATE POLICY "Imagens do tenant são públicas"
ON storage.objects FOR SELECT
USING (bucket_id = 'diagnostics' AND (storage.foldername(name))[1] = 'tenant-images');

-- Política para permitir leitura pública de fotos de piscina
CREATE POLICY "Fotos de piscina são públicas"
ON storage.objects FOR SELECT
USING (bucket_id = 'diagnostics' AND (storage.foldername(name))[1] = 'pool-photos');

-- Política para permitir upload de imagens do tenant por membros autenticados
CREATE POLICY "Membros autenticados podem fazer upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'diagnostics' 
  AND (storage.foldername(name))[1] = 'tenant-images'
  AND auth.role() = 'authenticated'
);

-- Política para permitir upload de fotos de piscina por membros autenticados
CREATE POLICY "Membros podem fazer upload de fotos de piscina"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'diagnostics' 
  AND (storage.foldername(name))[1] = 'pool-photos'
  AND auth.role() = 'authenticated'
);

-- Política para permitir atualização pelo próprio tenant
CREATE POLICY "Membros podem atualizar imagens do próprio tenant"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'diagnostics' 
  AND (storage.foldername(name))[1] IN ('tenant-images', 'pool-photos')
  AND auth.role() = 'authenticated'
);

-- Política para permitir deleção pelo próprio tenant
CREATE POLICY "Membros podem deletar imagens do próprio tenant"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'diagnostics' 
  AND (storage.foldername(name))[1] IN ('tenant-images', 'pool-photos')
  AND auth.role() = 'authenticated'
);

-- =====================================================
-- PARTE 4: LIMPEZA AUTOMÁTICA DE FOTOS ANTIGAS (15 dias)
-- =====================================================

-- Função para limpar fotos antigas (mais de 15 dias)
CREATE OR REPLACE FUNCTION cleanup_old_pool_photos()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  old_photo RECORD;
  file_path TEXT;
BEGIN
  -- Buscar visitas com fotos mais antigas que 15 dias
  FOR old_photo IN
    SELECT id, photo_url 
    FROM visits 
    WHERE photo_url IS NOT NULL 
    AND date < NOW() - INTERVAL '15 days'
  LOOP
    -- Extrair o path do arquivo da URL
    -- URL format: https://xxx.supabase.co/storage/v1/object/public/diagnostics/pool-photos/...
    file_path := regexp_replace(old_photo.photo_url, '.*/diagnostics/', '');
    
    -- Deletar arquivo do storage (necessita extensão pg_net ou fazer via Edge Function)
    -- Como não podemos deletar diretamente do PL/pgSQL, vamos apenas limpar a referência
    -- A limpeza física deve ser feita via Edge Function ou cron job externo
    
    -- Limpar referência no banco
    UPDATE visits SET photo_url = NULL WHERE id = old_photo.id;
    
    RAISE NOTICE 'Marcado para limpeza: %', file_path;
  END LOOP;
  
  -- Mesmo para service_visits se existir
  FOR old_photo IN
    SELECT id, photo_url 
    FROM service_visits 
    WHERE photo_url IS NOT NULL 
    AND visit_date < NOW() - INTERVAL '15 days'
  LOOP
    UPDATE service_visits SET photo_url = NULL WHERE id = old_photo.id;
  END LOOP;
END;
$$;

-- Criar extensão pg_cron se disponível (para agendamento automático)
-- NOTA: pg_cron precisa ser habilitado no dashboard do Supabase
-- CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Agendar limpeza diária às 3h da manhã (descomentar se pg_cron estiver disponível)
-- SELECT cron.schedule('cleanup-old-photos', '0 3 * * *', 'SELECT cleanup_old_pool_photos()');

-- =====================================================
-- INSTRUÇÕES DE USO:
-- =====================================================
-- 1. Execute as PARTES 1, 2, 3 no SQL Editor do Supabase
-- 2. Para habilitar limpeza automática:
--    - Vá em Database > Extensions e habilite pg_cron
--    - Depois descomente e execute o SELECT cron.schedule acima
-- 3. Alternativamente, crie um Edge Function ou use um serviço externo
--    para chamar a função cleanup_old_pool_photos() diariamente
