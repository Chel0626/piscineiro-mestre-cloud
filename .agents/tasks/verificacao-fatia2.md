# Verificação — FATIA 2 (Orçamentos / Avulsos)

Todos os comandos foram executados com `cwd = c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia2`.

## Arquivos alterados / criados

- `apps/pwa/src/components/ClienteAvulsoModal.tsx` (alterado) — nova prop opcional `orcamentoParaConverter`; pré-preenchimento a partir de `ad_hoc_clients` (flat + `details`); abre no Passo 3 em modo `realizado`; branch de UPDATE por `id` no `handleFinalizarServico`.
- `apps/pwa/src/app/dashboard/orcamentos/page.tsx` (novo) — página com abas Orçamentos / Serviços realizados, cards, badges, estados vazio/carregando, botão "+ Novo" e ação "Marcar como Realizado".
- `apps/pwa/src/components/Sidebar.tsx` (alterado) — item "Orçamentos / Avulsos" agora navega para `/dashboard/orcamentos`; estado/import/render órfãos do `ClienteAvulsoModal` removidos.

## 1. Type-check

Comando:

```
npx tsc --noEmit -p apps/pwa/tsconfig.json
```

Resultado: exit 1, 13 erros — TODOS pré-existentes em arquivos NÃO tocados nesta fatia:

- `apps/pwa/src/app/api/upload/route.ts` (2)
- `apps/pwa/src/app/dashboard/clientes/[id]/page.tsx` (1)
- `apps/pwa/src/components/FillReminder.tsx` (1)
- `apps/pwa/src/components/PaymentsDueWidget.tsx` (1)
- `apps/pwa/src/context/FillReminderContext.tsx` (1)
- `apps/pwa/src/hooks/useBilling.ts` (3)
- `apps/pwa/src/hooks/useClientDetails.ts` (1)
- `apps/pwa/src/hooks/usePayments.ts` (1)
- `apps/pwa/src/lib/visit-utils.ts` (1)

Critério atendido: **NENHUM erro novo** em `orcamentos/page.tsx`, `ClienteAvulsoModal.tsx` ou `Sidebar.tsx`.

## 2. Build

Comando:

```
npm run build --workspace @piscineiro/pwa
```

Resultado:

- `✓ Compiled successfully in 28.4s`
- `✓ Generating static pages (27/27)` (baseline era 26; +1 pela nova rota)
- Rota `/dashboard/orcamentos` presente em `apps/pwa/.next/routes-manifest.json`.
- Falha final `EINVAL ... copyfile '[externals]_node:inspector...'` na etapa de cópia standalone — quirk conhecido de Windows/worktree, **não é falha de código** (documentado no plano).

Critério atendido: compila com sucesso e emite a rota `/dashboard/orcamentos`.
