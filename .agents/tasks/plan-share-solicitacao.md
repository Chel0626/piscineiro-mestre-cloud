# Implementation Plan — Enviar Solicitação de Produtos via compartilhamento nativo

Objetivo: fazer o envio da **solicitação de produtos** (texto puro, sem foto) usar `navigator.share` com fallback padronizado para `wa.me`, reaproveitando o helper central `apps/pwa/src/lib/shareReport.ts`. Alterar **apenas a forma de enviar** — o conteúdo/formato do texto e o destinatário permanecem idênticos.

## Contexto descoberto na exploração

- `apps/pwa/src/lib/shareReport.ts` hoje exporta `buildReportMessage`, `compartilharRelatorio({ photoUrl, phone, textoLimpo, textoComLink })`, os tipos `ReportMessageInput` e `ShareOutcome`. **Não existe** função genérica de texto puro; a lógica de share de texto está embutida dentro de `compartilharRelatorio` (fallback 2 sem `navigator.share` e o ramo `NotAllowedError`).
- Normalização de telefone já usada em `compartilharRelatorio`: `phone.replace(/\D/g, '').replace(/^55/, '')` e depois prefixo `'https://wa.me/55' + phoneDigits` — isso evita o `5555` exigido pela abordagem congelada. A nova função genérica deve usar essa mesma normalização.
- `compartilharRelatorio` é consumido por: `ClienteAvulsoModal.tsx` (~linha 535), `app/dashboard/relatorios/page.tsx` (~linha 133), `VisitForm.tsx` (~linha 649). **Nenhum** desses pode mudar de comportamento — a assinatura pública e o fluxo do relatório de visita ficam intactos.
- Padrão de tratamento de `ShareOutcome` na UI (ref. `ClienteAvulsoModal.tsx` ~linhas 534-546): estado de `isSharing`/loading em `try/finally`; `toast.error` apenas quando `outcome.status === 'error'`; `'cancelled'` é silencioso; `shared`/`fallback-*` são sucesso.
- **Não há framework de testes** no app PWA (sem vitest/jest; `package.json` só tem `dev`/`build`/`start`/`lint`). Verificação usa os comandos reais: `npx tsc --noEmit`, `npm run lint`, `npm run build`, executados em `apps/pwa`.

### VisitProductManager.tsx — estado atual (handleSendWhatsApp, ~linhas 38-85)
- Monta `message` com `productsListText` (join de `- Nome (N unidades)`), cabeçalho "Olá, {client.name}!...". Telefone: `client.phone.replace(/\D/g, '')` e depois `https://wa.me/55${phoneNumber}?text=...` via `window.open(url, '_blank')`.
- Já tem `isSubmitting` (loading) e `disabled={isSubmitting}` no botão (~linha ~312). Já salva via `createProductRequest` ANTES do envio — isso é preservado.

### RequestedProductsWidget.tsx — estado atual (handleSendWhatsApp, ~linhas 201-224)
- Monta `message` via `buildWhatsappBudget(products, tenantPrices)` + total `toLocaleString('pt-BR', ...)`. Telefone: `cleanPhone = phone.replace(/\D/g,'')`; `formattedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55'+cleanPhone`; depois `https://api.whatsapp.com/send?phone=${formattedPhone}&text=...` via `window.open(whatsappUrl, '_blank')`.
- Função é **síncrona** e **não** tem estado de loading hoje; botão "WhatsApp" (~linha ~430) só tem `disabled={!request.clientPhone}`. Precisará virar `async` com estado de loading por-request.

---

## Itens do plano

- [ ] 1. Extrair `compartilharTexto` genérico em `shareReport.ts` e fazer `compartilharRelatorio` reutilizá-lo no caminho de texto, de forma retrocompatível.
      O que fazer: adicionar função exportada `compartilharTexto({ title, text, phone }: { title?: string; text: string; phone: string }): Promise<ShareOutcome>` que implementa a lógica hoje embutida: se `navigator.share` existir → `navigator.share({ title: title ?? 'Piscineiro Mestre', text })` retornando `{ status: 'shared' }`; senão (desktop/sem share) → `window.open('https://wa.me/55' + phoneDigits + '?text=' + encodeURIComponent(text), '_blank')` retornando `{ status: 'fallback-wa' }`. No `catch`: `AbortError` → `{ status: 'cancelled' }` (silencioso); `NotAllowedError` → degrada abrindo o mesmo `wa.me` e retorna `{ status: 'fallback-wa' }`; demais → `{ status: 'error', error }`. `phoneDigits = phone.replace(/\D/g, '').replace(/^55/, '')` (mesma normalização atual, sem duplicar o 55). Guardar os acessos a `navigator`/`window` com `typeof ... !== 'undefined'` como o código atual já faz.
      Diff conceitual: nova função autônoma adicionada ao arquivo; `ShareOutcome` já é exportado (nenhuma mudança de tipo necessária). `compartilharRelatorio` mantém assinatura e comportamento; apenas seus dois ramos de texto puro (fallback 2 "sem navigator.share" e `NotAllowedError`) podem delegar a `compartilharTexto({ title: 'Relatório de Manutenção', text: textoComLink, phone })` — o ramo com arquivo/foto (`navigator.share({ files })`) permanece intacto. Se a delegação complicar a semântica do fluxo de foto, manter `compartilharRelatorio` como está e só adicionar `compartilharTexto`; o requisito é não duplicar lógica desnecessariamente sem alterar o relatório de visita.
      Files: `apps/pwa/src/lib/shareReport.ts`
      Verify: `cd apps/pwa && npx tsc --noEmit` compila sem novos erros; `npm run lint` sem novos avisos no arquivo. (Confirma que a exportação e os tipos batem; não há suíte de testes no app.)

- [ ] 2. Trocar o envio em `VisitProductManager.tsx` para usar `compartilharTexto`, preservando montagem do texto e resolução do telefone.
      O que fazer: em `handleSendWhatsApp` (~linhas 38-85), manter todo o fluxo atual (validações, `createProductRequest`, construção de `message` e `productsListText`). Substituir o bloco `const phoneNumber = client.phone.replace(/\D/g,''); const url = 'https://wa.me/55'+...; window.open(url, '_blank');` por `const outcome = await compartilharTexto({ text: message, phone: client.phone });` e tratar: se `outcome.status === 'error'` → `toast.error('Não foi possível enviar. Tente novamente.')`; caso contrário manter o `toast.success('Solicitação enviada e salva no histórico!')` (sucesso inclui `shared`/`fallback-wa`; `cancelled` não deve disparar erro). Adicionar o import `import { compartilharTexto } from '@/lib/shareReport';`. O `isSubmitting`/`disabled` já existem e são mantidos (botão ~linha ~312).
      Diff conceitual: remove `window.open(wa.me...)` e passa a delegar à função genérica; `toast.error` apenas em erro real; texto e destinatário inalterados.
      Files: `apps/pwa/src/components/VisitProductManager.tsx`
      Verify: `cd apps/pwa && npx tsc --noEmit` e `npm run lint` passam. Revisão manual confirma que `message` e `client.phone` não foram alterados.

- [ ] 3. Trocar o envio em `RequestedProductsWidget.tsx` para usar `compartilharTexto`, tornando a função assíncrona com loading por-request e `toast.error` só em erro real.
      O que fazer: em `handleSendWhatsApp` (~linhas 201-224), manter a montagem de `message` (incluindo `buildWhatsappBudget` e o total formatado) e a resolução do telefone a partir de `request.clientPhone`. Substituir o bloco `const encodedMessage = ...; const whatsappUrl = 'https://api.whatsapp.com/send?...'; window.open(whatsappUrl, '_blank');` por `const outcome = await compartilharTexto({ text: message, phone });` (passar o `phone` original; a normalização/prefixo 55 é feita dentro da função genérica, cobrindo o fallback `wa.me/55<phone>` sem duplicar 55). Tornar a função `async`. Adicionar estado de loading por-request, ex. `const [sendingId, setSendingId] = useState<string | null>(null);`, setando `setSendingId(request.id)` no início e limpando em `finally`; no botão "WhatsApp" (~linha ~430) usar `disabled={!request.clientPhone || sendingId === request.id}` e trocar o rótulo para "Enviando..." quando `sendingId === request.id`. `toast.error('Não foi possível enviar. Tente novamente.')` apenas se `outcome.status === 'error'`. Adicionar `import { compartilharTexto } from '@/lib/shareReport';`.
      Diff conceitual: remove `window.open(api.whatsapp.com...)`; delega ao helper genérico; adiciona loading/disabled e toast de erro condicional; texto e destinatário preservados.
      Files: `apps/pwa/src/components/RequestedProductsWidget.tsx`
      Verify: `cd apps/pwa && npx tsc --noEmit` e `npm run lint` passam. Revisão manual confirma que `message` (via `buildWhatsappBudget`/total) e `request.clientPhone` continuam idênticos.

- [ ] 4. Verificação de integração final (build completo do app PWA).
      O que fazer: nada de código novo; validar que as três edições juntas compilam e constroem.
      Files: (nenhum)
      Verify: `cd apps/pwa && npm run build` conclui com sucesso (Next build via turbopack). Confirmar que `ClienteAvulsoModal.tsx`, `app/dashboard/relatorios/page.tsx` e `VisitForm.tsx` continuam usando `compartilharRelatorio` sem mudanças (retrocompatibilidade do relatório de visita).

## Notas e premissas

- Os caminhos são relativos à raiz do worktree `c:\dev\piscineiro-mestre\.worktrees\share-solicitacao`. Comandos de verificação rodam em `apps/pwa`.
- Premissa: por não haver suíte de testes no PWA, a verificação é `tsc --noEmit` + `lint` + `build`. Se for desejada cobertura automatizada do `compartilharTexto`, seria necessário introduzir um test runner — fora do escopo desta tarefa.
- Restrições respeitadas: não alterar conteúdo/formato do texto nem destinatário; não tocar `apps/owner`, `apps/super-admin`, schema do banco, hooks de dados, `.next/**` ou `.worktrees/**` (além deste plano em `.agents/tasks/`); `compartilharRelatorio` e o fluxo do relatório de visita permanecem intactos.
- A mensagem de `toast.error` sugerida ("Não foi possível enviar. Tente novamente.") é uma escolha de texto; o implementador pode alinhar ao wording existente, mas deve disparar somente quando `outcome.status === 'error'`.
