# Verificação — Fatia 1 (Orçamentos / Avulsos)

Worktree: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1` (branch `deploy/orcamentos-fatia1`).
Primeira iteração (não existia `review-fatia1.json`).

## Arquivos tocados
- `apps/pwa/src/lib/currency.ts` (novo) — util `formatCurrency` BRL.
- `apps/pwa/src/components/Sidebar.tsx` — label "Orçamentos / Avulsos" + ícone `FileText` (removido `Users` do import).
- `apps/pwa/src/components/PiscineiroProfileWidget.tsx` — removida a 2ª linha de avaliação (dentro do `CollapsibleContent`).
- `apps/pwa/src/components/ClienteAvulsoModal.tsx` — toggle modo orçamento/realizado, persistência ramificada, mensagem WhatsApp ramificada, share nativo, moeda BRL, correção do bug `docData` (ph/cloro/alcalinidade).

`apps/pwa/src/lib/shareReport.ts` NÃO foi modificado (relatório de visita depende dele).

## tsc

Comando (a partir do worktree):
```
npx tsc --noEmit -p apps/pwa/tsconfig.json
```
Resultado: 12 linhas `error TS` em `apps/pwa/**`, TODAS pré-existentes em arquivos NÃO tocados:
- `src/app/api/upload/route.ts` (25,26) — FormData.get
- `src/app/dashboard/clientes/[id]/page.tsx` (47)
- `src/components/FillReminder.tsx` (57)
- `src/components/PaymentsDueWidget.tsx` (27)
- `src/context/FillReminderContext.tsx` (47)
- `src/hooks/useBilling.ts` (78, 94, 105)
- `src/hooks/useClientDetails.ts` (61)
- `src/hooks/usePayments.ts` (75)
- `src/lib/visit-utils.ts` (2)

(Os 15 erros conhecidos do baseline contam algumas mensagens multi-linha; o total de linhas `error TS` distintas é 12.)

Critério atendido: NENHUM erro novo nos arquivos tocados. Especificamente, os erros antigos de `ClienteAvulsoModal.tsx(322-324)` (`relatorioData.ph/cloro/alcalinidade`) DESAPARECERAM após a correção do `docData`. Filtro por `ClienteAvulsoModal|Sidebar|PiscineiroProfileWidget|currency.ts|shareReport` retorna vazio.

## build

Comando (a partir do worktree):
```
npm run build --workspace @piscineiro/pwa
```
Resultado: `✓ Compiled successfully in 32.5s`, `✓ Generating static pages (26/26)`.
A etapa final falha com `EINVAL: invalid argument, copyfile ... .next\standalone\...` ao copiar os traced files no Windows — é a falha AMBIENTAL/standalone conhecida e ACEITÁVEL. A compilação em si concluiu com sucesso.
