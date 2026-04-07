# 🗂️ Mapeamento de Dados do Supabase - Referência Rápida

## Tabelas Confirmadas

| Tabela | Colunas Principais | Notas |
|--------|-------------------|-------|
| **profiles** | `id`, `name` | Apenas info do usuário. NÃO tem `role` ou `tenant_id` ❌ |
| **clients** | `id`, `name`, `service_value`, `worker_id`, `tenant_id` | Clientes da empresa. Vinculado ao tenant via `tenant_id` |
| **tenant_members** | `user_id`, `tenant_id`, `role` | **AQUI está o role!** Relação usuário-tenant |
| **tenants** | `id`, ... | Dados da empresa/tenant |
| **invoices** | (verificar) | Faturas |
| **product_requests** | `user_id`, `client_id` | Requisições de produtos |

## ❌ Tabelas NÃO Encontradas

- `workers` (não é tabela separada - use `profiles` ou `clients.worker_id`)
- `services` (não existe)

## 🔴 Erros Encontrados no Código

### Erro 1: apps/owner/src/context/AuthContext.tsx
```typescript
// ❌ ERRADO (linha ~53):
.from('profiles')
.select('role, tenant_id')  // Essas colunas não existem em profiles!

// ✅ CORRETO:
.from('tenant_members')
.select('role, tenant_id')
.eq('user_id', userId)
```

### Erro 2: apps/owner/src/app/revenue/page.tsx
```typescript
// ❌ ERRADO (antes):
.from('profiles')
.select('id, name, role')
.eq('role', 'worker')

// ✅ CORRETO (atual):
.from('profiles')
.select('id, name')  // Sem filtros - colunas role não existe
```

### Erro 3: apps/owner/src/app/api/workers/route.ts
```typescript
// ❌ SUSPEITO (linhas 40, 98, 169, 184):
.from('profiles')
.select('role, tenant_id')  // As colunas role, tenant_id não existem em profiles

// ✅ POSSIVELMENTE CORRETO:
.from('tenant_members')
.select('role, tenant_id')
.eq('user_id', userId)
```

## 🔧 Como Corrigir

### Regra Geral
- **Para `role` e `tenant_id`**: Use `tenant_members`
- **Para nome do usuário**: Use `profiles`
- **Para clientes**: Use `clients`

### Exemplo Correto
```typescript
// Buscar informações de um usuário com seu role
const { data: memberData } = await supabase
  .from('tenant_members')
  .select('role, tenant_id, user_id')
  .eq('user_id', userId)
  .single();

// Se precisar do nome do usuário, fazer segundo query
if (memberData) {
  const { data: profileData } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', userId)
    .single();
}
```

## ✅ Página de Receita - Status

**Corrigida em**: `apps/owner/src/app/revenue/page.tsx`

```typescript
// ✅ CORRETO - Busca clients do tenant
const { data: clientsData } = await supabase
  .from('clients')
  .select('id, name, service_value, worker_id')
  .eq('tenant_id', tenant.id);

// ✅ CORRETO - Busca todos os profiles sem filtros
const { data: profilesData } = await supabase
  .from('profiles')
  .select('id, name');

// ✅ CORRETO - Agregar em JavaScript
clients.forEach(client => {
  const worker = profiles.find(p => p.id === client.worker_id);
  // ... agregar revenue por worker
});
```

## 🧪 Teste Rápido

Execute no SQL Editor do Supabase:

```sql
-- Confirmar que role e tenant_id NÃO existem em profiles
SELECT COUNT(*) 
FROM information_schema.columns 
WHERE table_name='profiles' 
AND column_name IN ('role', 'tenant_id');

-- Resultado esperado: 0
```

## 📝 Status de Cada Arquivo

| Arquivo | Issue | Status |
|---------|-------|--------|
| `apps/owner/src/app/revenue/page.tsx` | Trata role/tenant_id como se existissem em profiles | ✅ CORRIGIDO |
| `apps/owner/src/context/AuthContext.tsx` | Correto - usa `tenant_members` | ✅ OK |
| `apps/owner/middleware.ts` | Linha 44 usa `profiles.select('role')` | ⚠️ REVISAR |
| `apps/owner/src/app/api/workers/route.ts` | Múltiplas linhas com erro | ⚠️ REVISAR |
| `packages/shared/src/auth/authService.ts` | Linhas 31, 73 com filtro de role | ⚠️ REVISAR |

## 🎯 Próxima Ação

1. Executar os testes do `VERIFY_DATABASE.sql` para confirmar
2. Fazer login no app local (`npm run dev`)
3. Navegar para `/revenue`
4. Verificar se os dados aparecem
5. Se falhar, compartilhar os logs do console
