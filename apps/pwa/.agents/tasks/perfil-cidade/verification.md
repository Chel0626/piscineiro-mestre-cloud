# Verificação — Perfil: sidebar refresh + cidade/estado

Executado a partir da raiz do worktree `c:\dev\piscineiro-mestre\.worktrees\perfil-cidade` (Windows PowerShell).

## 1. Typecheck

Comando:

```
npx tsc --noEmit -p apps/pwa/tsconfig.json
```

Resultado: 15 erros, TODOS pré-existentes e em arquivos NÃO tocados por esta tarefa
(`api/upload/route.ts`, `dashboard/clientes/[id]/page.tsx`, `ClienteAvulsoModal.tsx`,
`FillReminder.tsx`, `PaymentsDueWidget.tsx`, `FillReminderContext.tsx`, `useBilling.ts`,
`useClientDetails.ts`, `usePayments.ts`, `visit-utils.ts`).

Nenhum erro novo. Os arquivos alterados compilam limpos:
`PiscineiroSetupForm.tsx`, `PiscineiroProfileWidget.tsx`, `dashboard/perfil/page.tsx`,
`setup-piscineiro/page.tsx`, `lib/brazilStates.ts`, `lib/schemas/piscineiroSchema.ts`.

## 2. Build

Comando:

```
npm run build --workspace @piscineiro/pwa
```

Resultado: `✓ Compiled successfully in 18.0s` e `✓ Generating static pages (26/26)`
— incluindo `/dashboard`, `/dashboard/perfil` e `/setup-piscineiro`.

A única falha ocorre no passo final de cópia do bundle standalone no Windows:

```
⚠ Failed to copy traced files ... EINVAL: invalid argument, copyfile ... [externals]_node:inspector_...._.js
```

É a falha ambiental de `standalone`/`EINVAL` no Windows explicitamente marcada como
aceitável na tarefa. A compilação e a geração das páginas concluíram com sucesso antes
desse passo; não é um erro de código.

## 3. Migração de banco (NÃO executada)

Arquivo criado em `apps/pwa/.agents/tasks/perfil-cidade/migration.sql`:

```
alter table public.profiles add column if not exists state text;
```

O usuário roda esse SQL no Supabase antes de testar a gravação de `state`. Antes disso,
salvar um estado retorna erro (coluna inexistente) exibido num toast claro — os demais
campos vão no mesmo upsert, então o comportamento é "falha com mensagem", não quebra
silenciosa.

## 4. Checagem manual sugerida (requer migration.sql aplicado)

- Selecionar o estado → o campo cidade habilita e autocompleta municípios da UF (IBGE).
- Se o IBGE falhar, ainda é possível digitar a cidade livremente e salvar.
- Salvar em `/dashboard/perfil` → voltar ao `/dashboard` → o widget do sidebar reflete
  nome, telefone, "cidade - UF" e foto sem reload manual (refetch em foco/visibilidade/rota).
