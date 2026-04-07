# 🗂️ Análise Completa da Estrutura de Dados - Piscineiro App

## 📊 Resumo das Tabelas e Colunas

### Tabelas Identificadas no Código:

#### 1. **profiles**
- **Descrição**: Perfil de usuário (nome, informações básicas)
- **Colunas Confirmadas**: `id`, `name`
- **Colunas NÃO Existentes** ❌: `role`, `tenant_id`
- **Usada em**:
  - `apps/owner/src/app/revenue/page.tsx` - `.select('id, name')`
  - `apps/owner/src/app/routes/page.tsx` - `.select('id, name')`

#### 2. **clients**
- **Descrição**: Clientes da empresa
- **Colunas Confirmadas**: `id`, `name`, `service_value`, `worker_id`, `tenant_id`, `address`, `neighborhood`, `visit_days`, `visit_day`
- **Usada em**:
  - `apps/owner/src/app/revenue/page.tsx` - `.select('id, name, service_value, worker_id')`
  - `apps/owner/src/app/clients/[id]/page.tsx` - `.select('*')`
  - `apps/owner/src/app/routes/page.tsx` - `.select('id, name, address, neighborhood, worker_id, visit_days, visit_day')`

#### 3. **tenant_members** ⭐ (IMPORTANTE!)
- **Descrição**: Relação entre usuários e tenants (com role)
- **Colunas Confirmadas**: `user_id`, `tenant_id`, `role`
- **Usada em**:
  - `apps/owner/src/context/AuthContext.tsx` - `.select('role, tenant_id')` filtrando por `user_id`

#### 4. **tenants**
- **Descrição**: Dados dos tenants/empresas
- **Colunas Confirmadas**: `id`, e outras (consulte seu banco)
- **Usada em**:
  - `apps/owner/src/context/AuthContext.tsx` - `.select('*')`

#### 5. **invoices**
- **Descrição**: Faturas/Notas fiscais
- **Colunas Confirmadas**: Necessário verificar
- **Usada em**: Diversos lugares

#### 6. **product_requests**
- **Colunas Confirmadas**: `user_id`, `client_id`
- **Usada em**: `apps/owner/src/app/product-requests/page.tsx`

#### 7. **Tabelas Não Encontradas** ❌
- `workers` - Não existe como tabela separada
- `services` - Não existe como tabela separada

---

## 🔴 Problemas Encontrados

### 1. **Erro na página de receita** 
```
column profiles.role does not exist
column profiles.tenant_id does not exist
```

O código original estava tentando:
```typescript
.from('profiles')
.select('id, name, role')
.eq('role', 'worker')
```

**Problema**: A tabela `profiles` NÃO possui as colunas `role` nem `tenant_id`.

**Solução**: Esses dados estão em `tenant_members`, não em `profiles`.

### 2. **Confusion com estrutura de dados**
- A informação de `role` e `tenant_id` está em `tenant_members`
- Não em `profiles`
- Precisamos fazer JOINs apropriados

---

## ✅ Estrutura Correta do Sistema

```
auth.users (Supabase Auth)
   ↓ (id)
profiles (Informações do usuário)
   ↓ (id) 
tenant_members (Relação usuário-tenant com role)
   ↓ (tenant_id)
tenants (Dados da empresa)
```

```
tenants (Empresa)
   ↓ (id)
clients (Clientes da empresa)
   (workers_id referencia profiles via relacionamento)
```

---

## 🔧 Como Corrigir a Página de Receita

### Estratégia Correta:

```typescript
// Passo 1: Buscar clientes do tenant
const { data: clients } = await supabase
  .from('clients')
  .select('id, name, service_value, worker_id')
  .eq('tenant_id', tenant.id);

// Passo 2: Buscar todos os profiles (trabalhadores)
const { data: profiles } = await supabase
  .from('profiles')
  .select('id, name');

// Passo 3: Fazer a agregação em JavaScript
const workerStats = new Map();
clients.forEach(client => {
  if (!workerStats.has(client.worker_id)) {
    const worker = profiles.find(p => p.id === client.worker_id);
    workerStats.set(client.worker_id, {
      id: client.worker_id,
      name: worker?.name || 'Desconhecido',
      totalClients: 0,
      revenue: 0
    });
  }
  const stats = workerStats.get(client.worker_id);
  stats.totalClients += 1;
  stats.revenue += client.service_value || 0;
});
```

**⚠️ NÃO faça**:
- `.eq('role', 'worker')` em `profiles` (coluna não existe)
- `.eq('tenant_id', userId)` em `profiles` (coluna não existe)
- Filtrar workers direto em `profiles`

---

## 📍 Locais que Precisam Ser Corrigidos

### 1. **apps/owner/src/app/revenue/page.tsx** ❌
Usando incorretamente:
```typescript
.from('profiles')
.select('id, name, role')  // ❌ role não existe
.eq('role', 'worker')      // ❌ role não existe
```

✅ **Solução Aplicada**: Remover filtro, buscar todos os profiles

### 2. **apps/owner/middleware.ts**
Linha 44: `.select('role')` de `profiles`

**Status**: ⚠️ Precisa validar se está usando `tenant_members` ou `profiles`

### 3. **apps/owner/src/app/api/workers/route.ts**
Linhas 40, 98, 169, 184: Usa `.select('role, tenant_id')` de `profiles`

**Status**: ⚠️ Precisa verificar - deveria estar em `tenant_members`

### 4. **packages/shared/src/auth/authService.ts**
Linha 31, 73: `.select('role')` de `profiles`

**Status**: ⚠️ Precisa verificar - deveria estar em `tenant_members`

---

## 🧪 Script para Testar a Estrutura

```sql
-- Execute no SQL Editor do Supabase

-- Ver estrutura de profiles
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name='profiles' 
ORDER BY ordinal_position;

-- Ver estrutura de clients
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name='clients' 
ORDER BY ordinal_position;

-- Ver estrutura de tenant_members
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name='tenant_members' 
ORDER BY ordinal_position;

-- Contar registros
SELECT 
  'profiles' as table_name, COUNT(*) as count FROM profiles
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'tenant_members', COUNT(*) FROM tenant_members
UNION ALL
SELECT 'tenants', COUNT(*) FROM tenants;
```

---

## 📋 Checklist de Correção

- [x] Identificar tabelas corretas
- [x] Identificar colunas corretas
- [x] Remover filtros inexistentes da página de receita
- [ ] Corrigir middleware.ts (se necessário)
- [ ] Corrigir apps/owner/src/app/api/workers/route.ts (se necessário)
- [ ] Corrigir packages/shared/src/auth/authService.ts (se necessário)
- [ ] Testar com dados reais no ambiente local
- [ ] Validar no Vercel após correção

---

## 📝 Conclusão

**A página de receita já foi corrigida** para:
1. Buscar `clients` com filtro `tenant_id` ✅
2. Buscar `profiles` SEM filtros de `role` ou `tenant_id` ✅
3. Fazer agregação em JavaScript ✅

Os dados devem aparecer normalmente quando fizer login e navegar para `/revenue`.
