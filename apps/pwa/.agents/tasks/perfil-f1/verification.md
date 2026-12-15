# Verificação — Perfil do Piscineiro (Fase 1)

Ambiente: Windows + PowerShell. Comandos rodados a partir da raiz do worktree
`c:\dev\piscineiro-mestre\.worktrees\perfil-f1`.

## Comandos executados e resultados

### 1. Type-check

```
npx tsc --noEmit -p apps/pwa/tsconfig.json
```

Resultado: **15 erros, todos PRÉ-EXISTENTES e em arquivos NÃO tocados por esta tarefa.**
Nenhum dos 6 arquivos alterados aparece na lista de erros.

Arquivos com erros pré-existentes (não relacionados a esta tarefa):
- `apps/pwa/src/app/api/upload/route.ts` (2)
- `apps/pwa/src/app/dashboard/clientes/[id]/page.tsx` (1)
- `apps/pwa/src/components/ClienteAvulsoModal.tsx` (3)
- `apps/pwa/src/components/FillReminder.tsx` (1)
- `apps/pwa/src/components/PaymentsDueWidget.tsx` (1)
- `apps/pwa/src/context/FillReminderContext.tsx` (1)
- `apps/pwa/src/hooks/useBilling.ts` (3)
- `apps/pwa/src/hooks/useClientDetails.ts` (1)
- `apps/pwa/src/hooks/usePayments.ts` (1)
- `apps/pwa/src/lib/visit-utils.ts` (1)

Confirmação: a mesma contagem de 15 erros ocorre na árvore principal `c:\dev\piscineiro-mestre`
(sem as mudanças desta tarefa), confirmando que são pré-existentes.

Os DOIS consumidores compilam sem erro novo:
- `apps/pwa/src/app/dashboard/perfil/page.tsx` — OK
- `apps/pwa/src/app/setup-piscineiro/page.tsx` — OK

### 2. Build

```
npm run build --workspace @piscineiro/pwa
```

Resultado: **`✓ Compiled successfully in 33.8s`** e `✓ Generating static pages (26/26)`.

A única falha é no passo standalone de cópia de traces (`EINVAL: invalid argument, copyfile ...`
em `.next/standalone/...`), que é a falha ambiental do Windows descrita na spec como aceitável.
A compilação em si foi concluída com sucesso.

## Arquivos alterados

- `apps/pwa/src/lib/schemas/piscineiroSchema.ts` — schema zod enxuto (name, phone, city, email, avatarUrl).
- `apps/pwa/src/lib/uploadAvatar.ts` — novo helper de upload client-side para o bucket `diagnostics`.
- `apps/pwa/src/components/PiscineiroSetupForm.tsx` — form limpo (shadcn Form/FormField), sem código morto.
- `apps/pwa/src/app/dashboard/perfil/page.tsx` — salvar de verdade com toast, upload de avatar, preservar account_type, refletir UI.
- `apps/pwa/src/app/setup-piscineiro/page.tsx` — novo contrato, toast de sucesso, upload de avatar.
- `apps/pwa/src/components/PiscineiroProfileWidget.tsx` — exibe foto/nome/telefone/email/cidade + placeholder de estrelas (Fase 2).
- `apps/pwa/.agents/tasks/perfil-f1/migration.sql` — migração idempotente (entregue para rodar manualmente).
