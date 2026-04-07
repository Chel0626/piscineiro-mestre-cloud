# 🛠️ scripts/verify-database.sql

Execute este script no **SQL Editor** do Supabase para verificar a estrutura exata do banco de dados:

```sql
-- ===============================================
-- VERIFICAR ESTRUTURA DAS TABELAS PRINCIPAIS
-- ===============================================

-- 1. Verificar colunas da tabela 'profiles'
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name='profiles' 
  AND table_schema='public'
ORDER BY ordinal_position;

-- 2. Verificar colunas da tabela 'clients'
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name='clients' 
  AND table_schema='public'
ORDER BY ordinal_position;

-- 3. Verificar colunas da tabela 'tenant_members'
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name='tenant_members' 
  AND table_schema='public'
ORDER BY ordinal_position;

-- 4. Verificar colunas da tabela 'tenants'
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name='tenants' 
  AND table_schema='public'
ORDER BY ordinal_position;

-- 5. Contar registros em todas as tabelas principais
SELECT 
  'profiles' as table_name, COUNT(*) as record_count 
FROM profiles
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'tenant_members', COUNT(*) FROM tenant_members
UNION ALL
SELECT 'tenants', COUNT(*) FROM tenants
UNION ALL
SELECT 'invoices', COUNT(*) FROM invoices
UNION ALL
SELECT 'product_requests', COUNT(*) FROM product_requests;

-- 6. Verificar relacionamentos (Foreign Keys)
SELECT
  constraint_name,
  table_name,
  column_name,
  referenced_table_name,
  referenced_column_name
FROM information_schema.key_column_usage
WHERE table_schema='public'
AND referenced_table_name IS NOT NULL
ORDER BY table_name, constraint_name;

-- 7. Amostra de dados de cada tabela
SELECT 'profiles' as table_name, COUNT(*) as total LIMIT 5 FROM profiles
UNION ALL
SELECT 'clients', COUNT(*) FROM clients LIMIT 5
UNION ALL
SELECT 'tenant_members', COUNT(*) FROM tenant_members LIMIT 5
UNION ALL
SELECT 'tenants', COUNT(*) FROM tenants LIMIT 5;

-- 8. Específico: Verificar se profiles tem colunas 'role' ou 'tenant_id'
SELECT EXISTS(
  SELECT 1 FROM information_schema.columns 
  WHERE table_name='profiles' 
  AND column_name='role'
) as has_role_column,
EXISTS(
  SELECT 1 FROM information_schema.columns 
  WHERE table_name='profiles' 
  AND column_name='tenant_id'
) as has_tenant_id_column;
```

---

## 📋 Instruções para Executar

1. Acesse seu Supabase Dashboard
2. Vá para: **SQL Editor** (ou **SQL**)
3. Crie uma nova query
4. Cole o script acima
5. Clique em **Run** ou **Execute**
6. Veja os resultados

---

## 🎯 O que Esperar

**Resultado esperado para a query #8 (teste rápido)**:
- `has_role_column: false` - A coluna `role` NÃO existe em `profiles`
- `has_tenant_id_column: false` - A coluna `tenant_id` NÃO existe em `profiles`

**Se retornar `true`**, significa que as colunas existem e o código precisa ser ajustado diferentemente.

---

## 🚀 Próximos Passos

Após executar:

1. **Se as colunas faltam em `profiles`**:
   - A solução atual (buscar `profiles` e fazer join em JavaScript) está correta ✅

2. **Se as colunas existem em `profiles`**:
   - Reverter a mudança feita na `apps/owner/src/app/revenue/page.tsx`
   - Adicionar filtros `.eq('role', 'worker').eq('tenant_id', tenant.id)`

3. **Depois de verificar**:
   - Os dados de receita deverão aparecer normalmente na página `/revenue`
   - Se ainda houver erros, compartilhe os resultados desta análise
