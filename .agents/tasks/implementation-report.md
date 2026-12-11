# Relatório de implementação — Preços de produtos no PWA e orçamento no WhatsApp

Branch: `deploy/pwa-precos` (worktree `c:\dev\piscineiro-mestre\.worktrees\pwa-precos`). Sem push — apenas commits locais.

Esta iteração corrige os 4 achados de `.agents/tasks/review.json` / `code-review.md` (veredito CHANGES_REQUESTED) sobre a implementação já commitada em `93e0662`.

## Correções por achado

1. **[blocking] Evidência de verificação ausente.** Rodei build, lint, tsc e o spot-check `tsx` dos helpers puros; os resultados estão registrados na seção "Verificação" abaixo e resumidos na mensagem de commit.

2. **[non-blocking] Leitura sem filtro `active`.** Alinhei a leitura de `products` com a "Tabela de Preços" do owner (`apps/owner/src/app/products/page.tsx`, que usa `.eq('active', true)`). Adicionado `.eq('active', true)` em:
   - `apps/pwa/src/app/dashboard/produtos/page.tsx` → `fetchPrices`
   - `apps/pwa/src/components/RequestedProductsWidget.tsx` → `fetchPrices`
   Efeito: produtos com soft-delete do owner (`active = false`) deixam de aparecer na tela de preços do PWA e de entrar no orçamento, mantendo paridade com o owner.

3. **[non-blocking] Match por `name` exato frágil.** Adotei a normalização recomendada no design:
   - Nova função `normalizeName(name)` em `@/lib/pricing` (`String(name ?? '').trim().toLowerCase()`).
   - `getItemPrice` passou a cruzar por `normalizeName(p.name) === normalizeName(itemName)`, reduzindo falhas por capitalização/espaços.
   - Sinalização suave no card do widget (`RequestedProductsWidget.tsx`): itens com preço mostram o total por item em BRL; itens sem preço mostram "sem preço" discreto (`text-muted-foreground`), sem bloquear o envio. A mensagem de WhatsApp permanece com o formato exato do owner (`✅ {qty}x {name} - {BRL}` por item e `*Total estimado: {BRL}*`).

4. **[non-blocking] Dependência de schema/RLS não confirmada no doc.** Confirmação de ambiente (não há como validar runtime do Supabase aqui, mas confirmei o que é verificável no código):
   - **Schema `products`:** não há `CREATE TABLE public.products` versionado em nenhum `.sql` do repo. O SQL versionado só define `client_products` (estoque, com RLS por tenant) e `product_requests`. As colunas `id, tenant_id, name, price, active` são inferidas do uso autoritativo do owner (`apps/owner/src/app/products/page.tsx`: `select('*').eq('tenant_id', id).eq('active', true)`, `insert({tenant_id, name, price})`, `update({price}).eq('id', id)`, soft-delete `update({active:false})`). A implementação do PWA segue exatamente esse contrato.
   - **RLS de escrita do papel `solo`:** não há policy de `products` versionada; se o `solo` pode `insert`/`update` em `products` do próprio tenant é **desconhecido** e só verificável em runtime no Supabase. O código já trata falha de escrita por RLS com toast específico ("Pode faltar permissão no banco (RLS)") e `console.error`, sem contornar de forma insegura. **Ação pendente para o usuário:** se a gravação for barrada em produção, aplicar policy no Supabase permitindo o `solo` do tenant inserir/atualizar `products` do próprio `tenant_id` (ajuste de banco, fora do escopo de código).
   - **Tipo de `product_requests.products`:** o SQL versionado diverge (`TEXT[]` em `SUPABASE_ALL_TABLES.sql` vs `jsonb` em `SUPABASE_CHECK_PRODUCT_REQUESTS.sql`); o código do PWA e do owner assume JSONB string-ou-objeto. Se produção for `TEXT[]`, `qty` cai para 1 e o match é só por `name` — ainda funciona.

## Verificação (rodada nesta iteração)

Ambiente: Windows + PowerShell. `node_modules` já presente no worktree (não precisou `npm install`).

- **Spot-check dos helpers puros (`@/lib/pricing`) via `npx tsx`** — arquivo temporário `_pricing_check.ts` (removido após uso), cobrindo `getItemPrice` (string, objeto com/sem price, sem match → 0, price inválido → 0, normalização case/espaço), `parsePriceInput` (vírgula, negativo, NaN, vazio, limite superior, zero), `buildPriceMap` (desempate menor `id`, dedup por `name`), `mergeStandardWithPrices` (sem duplicata de `name`, preço cruzado) e `buildWhatsappBudget` (formato/soma/BRL, item a R$ 0,00).
  Resultado: **`OK: todos os asserts de @/lib/pricing passaram` — exit 0.**

- **`npx tsc --noEmit -p apps/pwa/tsconfig.json`** — compila com erros **pré-existentes** apenas, em arquivos não tocados:
  `app/api/upload/route.ts`, `app/dashboard/clientes/[id]/page.tsx`, `components/ClienteAvulsoModal.tsx`, `components/FillReminder.tsx`, `components/PaymentsDueWidget.tsx`, `context/FillReminderContext.tsx`, `hooks/useBilling.ts`, `hooks/useClientDetails.ts`, `hooks/usePayments.ts`, `lib/visit-utils.ts`.
  **Nenhum dos arquivos desta tarefa** (`lib/pricing.ts`, `app/dashboard/produtos/page.tsx`, `components/RequestedProductsWidget.tsx`, `components/Sidebar.tsx`) aparece na lista de erros — **nenhum erro de tipo novo introduzido.**

- **`npm run build --workspace @piscineiro/pwa`** — **`✓ Compiled successfully in 31.4s`**, `✓ Generating static pages (25/25)`. Falha apenas no passo final `standalone` com `EINVAL: copyfile` (cópia de chunk do Turbopack no Windows) — erro **ambiental/aceitável** descrito na tarefa, não relacionado ao código.
  Rota nova confirmada: `apps/pwa/.next/server/app/dashboard/produtos/page.js` existe (diretório `dashboard/produtos` presente na saída do build).

- **`npm run lint --workspace @piscineiro/pwa`** — falha com 82 errors/123 warnings **pré-existentes** em todo o projeto (`check-db.js`, `functions/src/*`, vários componentes/hooks). Os avisos de `@typescript-eslint/no-explicit-any` nos arquivos da tarefa (`pricing.ts` linhas 32/115/120; widget linha 387) já existiam no commit `93e0662` e seguem o contrato do design e o padrão do owner. As adições desta iteração (`normalizeName(name: unknown)` e o JSX do card) **não introduzem nenhum `any` novo.**

## Arquivos tocados nesta iteração

- `apps/pwa/src/lib/pricing.ts` — `normalizeName` + `getItemPrice` cruzando por nome normalizado.
- `apps/pwa/src/app/dashboard/produtos/page.tsx` — `.eq('active', true)` na leitura.
- `apps/pwa/src/components/RequestedProductsWidget.tsx` — `.eq('active', true)` na leitura; preço por item / "sem preço" no card.
