# Polimento de Solicitar Produtos + compartilhamento de relatório via Web Share API

Dois blocos independentes no app PWA. Bloco A ajusta a tela/entrada de solicitação de produtos: contém o botão SOLICITAR PRODUTOS no card de rota, remove o rótulo de medida da exibição, retira três itens do catálogo e troca o verbo do botão de confirmação de "Enviar" para "Salvar". Bloco B centraliza a montagem do texto do relatório e o envio num módulo `shareReport.ts` React-free, passando a compartilhar a foto real da piscina via `navigator.share` com fallbacks para texto+link e `wa.me`. Os dois chamadores (tela de sucesso da visita e "Relatórios Recentes") foram religados ao helper mantendo suas regras próprias de destinatário e visibilidade.

**Watch for:** o único ponto aberto é uma inconsistência de cópia entre os dois chamadores na mensagem de toast de erro real — não bloqueante (confirmed). Os pontos de risco do design congelado foram verificados: ordem checklist→produtos-utilizados, emojis e faixas ideais preservados (confirmed); regra de destinatário worker→tenant resolvida antes do helper (confirmed); prefixo `55` não duplicado (confirmed).

**Verdict**: APPROVED

## High-level view

Bloco A faz exatamente o que o design congelado pede. Os três botões do card de rota agora têm o ícone com `shrink-0` e o rótulo em `<span className="min-w-0 truncate">`, resolvendo o overflow sem tocar em navegação ou handlers. O rótulo de unidade some só da `<li>` da página solicitar-produtos; o campo `product.unit` continua no modelo e nos demais consumidores. O catálogo perde precisamente `floculante`, `anti-espuma` e `sal`, e a lógica do gerador de sal em VisitForm segue intacta porque acessa `selectedProductsToRequest['sal']` por string, sem depender de entrada em `STANDARD_PRODUCTS`. O botão de confirmação passa a dizer "Salvar Solicitação" / "Salvando...", mudança só de texto.

Bloco B extrai a montagem do texto para `buildReportMessage`, uma única fonte que reproduz o formato atual byte a byte e só emite a linha da foto quando `includePhotoUrl === true` e há `photoUrl`. `compartilharRelatorio` implementa os três caminhos previstos: `navigator.share` com arquivo, fallback texto+link, e fallback `wa.me` no desktop. `AbortError` retorna silencioso, `NotAllowedError` degrada para `wa.me` sem travar, e o `fetch` da foto que falha cai para o fallback de texto em vez de lançar.

Os dois chamadores preservam o que lhes é particular. VisitForm mantém a visibilidade só para `owner`/`solo`, chama `onFinish()` e tem estado de loading anti-clique-duplo. A página de relatórios resolve o telefone (worker→`tenants.phone`, senão cliente) com os toasts de telefone ausente antes de chamar o helper, e desabilita o botão da data em compartilhamento. Schema, `useProductRequests` e os apps owner/super-admin não foram tocados; ambos os commits usam `michelhm91@gmail.com`.

<details>
<summary>Issues (1)</summary>

1. **Mensagem de erro assimétrica entre chamadores** (não bloqueante) — em erro real de compartilhamento, VisitForm mostra "Não foi possível compartilhar o relatório." e a página de relatórios mostra "Erro ao preparar mensagem"; considerar unificar o texto. Não altera comportamento nem falha nenhum requisito congelado.

</details>

<details>
<summary>Details</summary>

### A1 — Botão SOLICITAR PRODUTOS contido e alinhado

Os três botões da linha de ação (`REGISTRAR VISITA`, `SOLICITAR PRODUTOS`, `CONCLUIR`) mantêm o sizing compartilhado `flex-1 min-w-[140px] h-12 text-sm font-bold`. A correção é puramente de layout: cada ícone ganhou `shrink-0` e cada rótulo foi embrulhado em `<span className="min-w-0 truncate">`, permitindo que o texto trunque em vez de estourar a borda do card. Nenhum `onClick`, `onRequestProducts`, `variant`, `disabled` ou navegação foi alterado — o diff toca só as linhas de ícone/rótulo (confirmed).

### A2 — Rótulo de medida removido só da exibição

A única mudança na `<li>` da página solicitar-produtos é a remoção do `<span class="text-xs ...">{product.unit}</span>`. O contador de -/número/+, o badge "já no pedido", a lógica de importação do pedido em aberto e os handlers ficam intactos. O campo `product.unit` permanece em `ProductDefinition` e continua consumido por pricing/VisitForm/etc. — removeu-se a renderização, não o dado (confirmed).

### A3 — Três itens ausentes do catálogo, sem referências quebradas

`STANDARD_PRODUCTS` perde exatamente `floculante`, `anti-espuma` e `sal` (Sal para Gerador de Cloro); todas as demais entradas, incluindo a linha duplicada de `hipoclorito`, `peroxido` e `tratamento-semanal`, permanecem. Uma varredura no worktree confirma que não restam referências a `floculante` nem `anti-espuma`. As únicas ocorrências de `'sal'` são a lógica de auto-adição do gerador de cloro em `VisitForm.tsx` (linhas 421–434), que lê/escreve `selectedProductsToRequest['sal']` por string e não depende de entrada no catálogo — essa lógica não foi tocada, conforme a restrição (confirmed).

### A4 — Verbo do botão de confirmação

O ternário passou de `{isSaving ? 'Enviando...' : 'Enviar Solicitação'}` para `{isSaving ? 'Salvando...' : 'Salvar Solicitação'}`. `onClick={handleSubmit}`, `disabled` e o handler não mudaram. A troca do estado de loading para "Salvando..." é a extensão coerente registrada e aprovada no plano (confirmed).

### Bloco B — `buildReportMessage` preserva o formato exatamente

O texto montado reproduz, na mesma ordem, cabeçalho `🏊 Relatório da Manutenção - <nome>`, `📅 Data`, `⏰ *Saída:*`, `💧 Parâmetros da Água` com pH/Cloro/Alcalinidade/Condição e as mesmas faixas ideais, `🔄 Processos Realizados` antes de `🧪 Produtos Utilizados`, `📦 Solicitação de Produtos`, `📝 Obs Geral`, `✅ Visita concluída!` e o rodapé. Comparado linha a linha com o texto original dos dois handlers, os guardas condicionais por campo e o formato são idênticos. A linha `📸 Foto da Piscina` só é emitida quando `opts.includePhotoUrl === true` e `photoUrl` existe — ou seja, está no `textoComLink` e fora do `textoLimpo`, como exigido (confirmed). A data é formatada com `toLocaleDateString('pt-BR')` quando é `Date` e repassada quando já é string, cobrindo tanto o VisitForm (passa `new Date()`) quanto a página de relatórios (passa a data já formatada).

### Bloco B — Os três caminhos de `compartilharRelatorio`

```
sem navigator.share? ──► Fallback 2: wa.me/55<digits sem 55 dup>
        │ (tem share)
        ▼
  há photoUrl? ─► fetch→blob→File (falha de CORS/rede ⇒ file=null, não lança)
        │
        ▼
  file && canShare({files})? ──► navigator.share({text: textoLimpo, files})  [status: shared]
        │ não
        ▼
  navigator.share({text: textoComLink})                                       [status: fallback-link]
        │ throw
        ▼
  AbortError ──► cancelled (silencioso)
  NotAllowedError ──► wa.me (fallback-wa, sem travar)
  demais ──► error (UI mostra toast)
```

O `fetch` da foto está dentro do próprio `try/catch` que zera `file` em falha, então CORS/offline degrada para o fallback de texto em vez de abortar. `AbortError` retorna `{ status: 'cancelled' }` e nenhum chamador trata esse status como erro, então não há toast no cancelamento. `NotAllowedError` (iOS Safari perdendo user-activation após o fetch) cai para `wa.me` e resolve a promise, de modo que o estado de loading do botão sempre encerra. O `phoneDigits` faz `.replace(/\D/g,'').replace(/^55/,'')` antes de prefixar `'55'`, evitando duplicar o DDI em números que já vêm com `55` da página de relatórios (confirmed).

### Bloco B — VisitForm religado ao helper

O botão do passo 6 continua condicionado a `role === 'owner' || role === 'solo'`. O guarda `!client?.phone` com `toast.error` permanece antes de montar o texto. Há `isSharingReport` que bloqueia reentrada (`if (isSharingReport) return;`) e desabilita o botão, trocando o rótulo para "Compartilhando...". `onFinish()` é chamado no `finally`, preservando o retorno ao dashboard após o fluxo (confirmed).

### Bloco B — Página de relatórios preserva a regra de destinatário

A resolução do telefone acontece antes do helper: o ramo `role === 'worker'` continua buscando `tenants.phone` com o toast de telefone da empresa ausente, e o caso contrário usa o telefone do cliente com seu toast. O `targetPhone` resolvido é passado ao helper como está — a regra de destinatário não migrou para dentro de `compartilharRelatorio`. `sharingReportId` desabilita o botão da data correspondente durante o compartilhamento, evitando clique duplo por relatório (confirmed).

### Observação de consistência entre chamadores

As mensagens de erro real divergem entre os dois chamadores: VisitForm usa "Não foi possível compartilhar o relatório." e a página de relatórios usa "Erro ao preparar mensagem" (o mesmo texto do catch externo pré-existente). Sugestão de unificação de cópia, não bloqueante; não é regressão nem falha de requisito (confirmed).

### Evidência de verificação (lida, não re-executada)

O plano registra, a partir do root do worktree: `npx tsc --noEmit -p apps/pwa/tsconfig.json` com 15 erros, todos pré-existentes em arquivos não tocados, e zero erros nos arquivos criados/modificados; `npm run build --workspace @piscineiro/pwa` atingindo `Compiled successfully in 39.9s` com `Generating static pages (26/26)`, incluindo as rotas `/dashboard/solicitar-produtos/[clientId]` e `/dashboard/relatorios`. A falha subsequente de standalone (`EINVAL: copyfile`) é ambiental do Windows e aceitável conforme o plano. Evidência presente e suficiente; nenhum spot-check adicional necessário.

</details>

<details>
<summary>Arquivos alterados</summary>

- `apps/pwa/src/components/DailyRouteWidget.tsx` — A1: `shrink-0` nos ícones e rótulos em `<span min-w-0 truncate>` nos três botões de ação.
- `apps/pwa/src/app/dashboard/solicitar-produtos/[clientId]/page.tsx` — A2: remoção do `<span>` de unidade na lista; A4: rótulo "Salvar Solicitação"/"Salvando...".
- `apps/pwa/src/lib/products.ts` — A3: remoção de `floculante`, `anti-espuma`, `sal` de `STANDARD_PRODUCTS`.
- `apps/pwa/src/lib/shareReport.ts` — B1 (novo): `buildReportMessage` + `compartilharRelatorio` + tipos `ReportMessageInput`/`ShareOutcome`.
- `apps/pwa/src/components/VisitForm.tsx` — B2: `handleSendReportWhatsApp` async via helper, loading, `onFinish()` preservado.
- `apps/pwa/src/app/dashboard/relatorios/page.tsx` — B3: `handleSendWhatsApp` via helper, destinatário resolvido antes, loading por relatório.
- `.agents/tasks/plan-polish-share.md` — documento de plano/verificação.

Diff completo: `git -C c:\dev\piscineiro-mestre\.worktrees\polish-share diff prod/feature/owner-dashboard-setup...HEAD`

</details>
