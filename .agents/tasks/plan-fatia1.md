# Plano de Implementação — Fatia 1 (Orçamentos / Avulsos)

Worktree: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1` (branch `deploy/orcamentos-fatia1`).
Todos os caminhos abaixo são absolutos dentro desse worktree. Trabalhe SEMPRE dentro dele; caminhos relativos a partir do cwd da sessão caem no workspace pai e NÃO devem ser usados.

## Contexto verificado durante a exploração (não re-decidir)

- **Assinatura real de `compartilharRelatorio`** (lida de `apps/pwa/src/lib/shareReport.ts`), um único objeto desestruturado, retorna `Promise<ShareOutcome>`:
  ```ts
  export async function compartilharRelatorio({
    photoUrl,
    phone,
    textoLimpo,
    textoComLink,
  }: {
    photoUrl?: string | null;
    phone: string;
    textoLimpo: string;
    textoComLink: string;
  }): Promise<ShareOutcome>
  ```
  `ShareOutcome` = `{status:'shared'} | {status:'fallback-link'} | {status:'fallback-wa'} | {status:'cancelled'} | {status:'error'; error:unknown}`. O helper já trata: sem `navigator.share` → `wa.me` (fallback-wa); `AbortError` → `cancelled` (silencioso); `NotAllowedError` → degrada para `wa.me`. Como o avulso **não tem foto**, passar `photoUrl: null` cai direto no fallback de texto (share só texto ou `wa.me`). NÃO alterar `shareReport.ts` — o relatório de visita em produção depende dele.

- **Filtro do `useBilling`** (lido de `apps/pwa/src/hooks/useBilling.ts`, função `fetchAvulsos`): soma `service_value` de `ad_hoc_clients` com `.eq('tenant_id', tenant.id)`, **`.eq('status', 'paid')`** (coluna de nível superior, NÃO `details->>status`), e `service_date` entre o primeiro e o último dia do mês corrente (`.gte('service_date', firstDay).lte('service_date', lastDay)`, formato `YYYY-MM-DD`). Conclusão: para um Serviço Realizado entrar no faturamento do mês é obrigatório gravar a **coluna `status = 'paid'`** e um `service_date` dentro do mês corrente. Um Orçamento NÃO deve ter `status = 'paid'`.

- **Decisão — default do toggle:** `modo: 'orcamento' | 'realizado'` com default **`'realizado'`**, para preservar o fluxo comum atual (serviço concluído) e não surpreender quem já usa o modal.

- **Decisão — util de moeda:** criar UM helper `formatCurrency(value: number): string` em novo arquivo `apps/pwa/src/lib/currency.ts`, seguindo o padrão de `BillingWidget.tsx` (`new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)`), e importá-lo no `ClienteAvulsoModal.tsx`. Não existe util de moeda compartilhado hoje (confirmado); o de `BillingWidget` é função local com lógica extra de `showValues`, então não é reutilizável diretamente. Centralizar num único lugar evita duplicar a lógica nos 5 pontos do modal.

- **Migration:** NÃO é necessária. A coluna `ad_hoc_clients.status TEXT DEFAULT 'pending'` já existe, sem CHECK/enum. NÃO rodar SQL.

## Base de verificação (gates reais do projeto)

Descoberto na exploração: o app `apps/pwa` **não tem framework de testes** (sem vitest/jest; `package.json` só expõe `dev`, `build`, `start`, `lint`). Além disso, `next.config.mjs` define `eslint.ignoreDuringBuilds: true` e `typescript.ignoreBuildErrors: true`, então `next build` **não** falha por erro de tipo/lint — serve apenas para confirmar que o app empacota.

Baselines medidos ANTES de qualquer mudança (para comparar depois):
- `npx tsc --noEmit -p tsconfig.json` está **vermelho** no repo inteiro (erros pré-existentes). Entre eles, os da refatoração atual: `ClienteAvulsoModal.tsx(322-324)` — `relatorioData.ph/cloro/alcalinidade` não existem em `{ descricaoServico: string }` (bug legado de `docData`). A refatoração deve ELIMINAR esses 3 erros (ver item 4) e NÃO introduzir novos.
- `npx eslint` nos 4 arquivos-alvo, baseline atual:
  - `Sidebar.tsx`: 0 problemas.
  - `PiscineiroProfileWidget.tsx`: 0 problemas.
  - `shareReport.ts`: 0 problemas.
  - `ClienteAvulsoModal.tsx`: 2 errors + 3 warnings PRÉ-EXISTENTES → `13:36 'FileText' unused` (warning), `13:84 'Search' unused` (warning), `20:21 any` (error), `54:25 'error' unused` (warning), `198:69 any` (error). Os dois `any` e o `error`/`Search` são fora de escopo; NÃO precisam ser corrigidos, mas também NÃO podem aumentar. O warning de `FileText` unused deve DESAPARECER após o item 3 (o import `FileText` já existe no arquivo e passará a ser usado).

Comandos de verificação usados nos itens (rodar sempre a partir de `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa`):
- Lint por arquivo: `npx eslint <arquivos>` — comparar contra o baseline acima (nenhum problema NOVO).
- Tipo por arquivo: `npx tsc --noEmit -p tsconfig.json` e filtrar as linhas do arquivo alterado — não pode haver erro NOVO; os de `ClienteAvulsoModal.tsx(322-324)` devem sumir.
- Empacotamento (uma vez, ao final): `npm run build` — conclui sem erro de compilação/módulo.

---

# Implementation Plan

- [ ] 1. Criar o helper de moeda `formatCurrency` reutilizável.
      Novo arquivo exportando `export function formatCurrency(value: number): string { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value); }`. Esta é a fonte única usada no item 4; não duplicar a lógica nos pontos de exibição.
      Files: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa\src\lib\currency.ts`
      Verify: `npx eslint src/lib/currency.ts` — 0 problemas; `npx tsc --noEmit -p tsconfig.json` — nenhum erro referente a `src/lib/currency.ts`.

- [ ] 2. Sidebar: renomear o item e trocar o ícone.
      Em `Sidebar.tsx`: adicionar `FileText` ao import do `lucide-react` (linha 5) e trocar `<Users className="mr-2 h-4 w-4" />` por `<FileText className="mr-2 h-4 w-4" />` no botão do avulso (~linhas 85-93); trocar o texto `Cliente Avulso` por `Orçamentos / Avulsos`. `Users` não é usado em nenhum outro ponto deste arquivo (confirmado na leitura) → **remover `Users`** do import para não gerar warning de import não usado. Manter os demais imports (`X, Briefcase, Tag, MessageSquarePlus, ShoppingCart`) e NÃO mudar o `onClick` (continua `setIsClienteAvulsoModalOpen(true)` — a página dedicada é da fatia 2).
      Files: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa\src\components\Sidebar.tsx`
      Verify: `npx eslint src/components/Sidebar.tsx` — 0 problemas (sem warning de `Users` não usado); `npx tsc --noEmit -p tsconfig.json` — nenhum erro referente a `Sidebar.tsx`.

- [ ] 3. PiscineiroProfileWidget: remover a 2ª linha de avaliação (duplicada).
      Em `PiscineiroProfileWidget.tsx`, remover o bloco dentro do `CollapsibleContent` que renderiza a segunda estrela/avaliações — o `div` com comentário `{/* TODO Fase 2: média e nº de avaliações virão do tenant dos piscineiros. */}` seguido de `<Star className="w-4 h-4 ..."/>` e o `span` com `rating.toLocaleString(...) · {reviewCount} avaliações` (bloco ~linhas 280-291, o de `w-4 h-4`). MANTER a ocorrência do cabeçalho/trigger (a de `w-3.5 h-3.5`, ~linhas 229-239). As consts `rating`/`reviewCount` permanecem (ainda usadas no cabeçalho).
      Files: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa\src\components\PiscineiroProfileWidget.tsx`
      Verify: `npx eslint src/components/PiscineiroProfileWidget.tsx` — 0 problemas (nenhum símbolo passou a ser não usado); `npx tsc --noEmit -p tsconfig.json` — nenhum erro referente a este arquivo.

- [ ] 4. ClienteAvulsoModal: estado do toggle, util de moeda e correção do `docData` (fundação dos demais itens).
      Em `ClienteAvulsoModal.tsx`: (a) adicionar `import { formatCurrency } from '@/lib/currency';`. (b) adicionar estado `const [modo, setModo] = useState<'orcamento' | 'realizado'>('realizado');` junto dos demais `useState` (~linhas 72-76) e resetá-lo para `'realizado'` nos dois `useEffect`/`handleClose` que reinicializam o form (o de abertura com `existingService`, ~linhas 86-127, e o `handleClose`, ~linhas 453-472). (c) Corrigir o bug legado em `docData` (~linhas 320-324): NÃO gravar `ph: relatorioData.ph`, `chlorine: relatorioData.cloro`, `alkalinity: relatorioData.alcalinidade` (esses campos não existem em `relatorioData` e viram `undefined`/erro de tipo). Remover as três linhas (não propagar o bug); não introduzir novos campos `undefined`. Esta remoção elimina os erros `tsc` em `ClienteAvulsoModal.tsx(322-324)`.
      Files: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa\src\components\ClienteAvulsoModal.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` — os erros das linhas 322-324 (`ph/cloro/alcalinidade`) NÃO aparecem mais e nenhum erro novo surge no arquivo; `npx eslint src/components/ClienteAvulsoModal.tsx` — não aumenta em relação ao baseline (2 errors `any` + warnings restantes), e o import `formatCurrency` não fica como não usado após o item 7.

- [ ] 5. ClienteAvulsoModal: UI do toggle no topo do Passo 3 + labels dos botões ramificados.
      No bloco `currentStep === 3` e `!servicoConcluido` (~linhas 760-840), adicionar no TOPO um toggle de duas opções (dois `button`/radios estilizados) controlando `modo`: "Gerar Orçamento" (`modo==='orcamento'`) e "Serviço Realizado" (`modo==='realizado'`), com destaque visual claro do selecionado (ex.: mesma linguagem visual dos radios do Passo 1). No rodapé (~linhas 843-867), o botão principal do Passo 3 passa a exibir: `modo==='orcamento'` → `Gerar Orçamento`; `modo==='realizado'` → manter o atual (`serviceMode==='schedule' ? 'Agendar Serviço' : 'Finalizar Serviço'`) e o estado `isSubmitting` (`'Salvando...'`). Na tela de sucesso (`servicoConcluido`, ~linhas 762-787), o botão de envio exibe: `modo==='orcamento'` → `Enviar Orçamento no WhatsApp`; senão `Enviar Relatório no WhatsApp`. O toggle é uma dimensão ADICIONAL ao `serviceMode` (schedule/execute) — não substitui nem quebra o agendamento.
      Files: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa\src\components\ClienteAvulsoModal.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` — sem erro novo no arquivo; `npm run build` (ao final, item 8) empacota. Inspeção manual: ao abrir o modal e ir ao Passo 3, o toggle aparece com "Serviço Realizado" selecionado por padrão e os textos dos botões mudam conforme a opção.

- [ ] 6. ClienteAvulsoModal: ramificar a persistência em `handleFinalizarServico`.
      Em `handleFinalizarServico` (~linhas 215-360): (a) quando `modo==='orcamento'`: PULAR o cálculo de `nextSandChange` (manter `nextSandChange = null`, não executar o `today.setMonth(+18)`), PULAR o `update` em `clients` de `filter_model/filter_sand_kg/last_sand_change/next_sand_change` (bloco ~linhas 298-308), gravar `details.status = 'orcamento'` e NÃO gravar a coluna `status='paid'` (deixar a coluna no default/`'pending'`, nunca `'paid'`). (b) quando `modo==='realizado'`: manter o comportamento atual (cálculo +18 meses para Troca de areia, update em `clients`, `details.status = serviceMode==='schedule' ? 'scheduled' : 'completed'`) E acrescentar ao `docData` a **coluna de nível superior `status: 'paid'`** para entrar no `useBilling` (filtro confirmado `status='paid'` + `service_date` no mês). Manter `service_date`/`month` coerentes como o código já faz (`service_date = serviceMode==='schedule' ? scheduledDate : new Date().toISOString()`, `month = new Date().toISOString().slice(0,7)`). O registro do orçamento DEVE ser persistido (insert normal em `ad_hoc_clients`), não é só gerar mensagem. Ajustar os `toast`/fluxo de sucesso para o orçamento (não usar texto "agendado"; abrir a tela de sucesso com `servicoConcluido=true` para permitir o envio).
      Files: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa\src\components\ClienteAvulsoModal.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` — sem erro novo no arquivo. Inspeção manual/code-review: no modo Orçamento o objeto gravado tem `details.status==='orcamento'` e nunca `status:'paid'`, sem tocar em `clients`; no modo Serviço Realizado o objeto tem `status:'paid'` e `service_date` no mês corrente (condizente com o filtro de `useBilling`).

- [ ] 7. ClienteAvulsoModal: ramificar a mensagem em `handleEnviarWhatsApp`, migrar para `compartilharRelatorio` e aplicar moeda BRL.
      Em `handleEnviarWhatsApp` (~linhas 363-450): (a) tornar a função `async`, montar o `message` localmente (sem reusar `buildReportMessage`, que é de manutenção). (b) Ramificar por `modo`: **Orçamento** → cabeçalho `📋 *ORÇAMENTO DE SERVIÇO TÉCNICO*\n*MHM Piscinas & Serviços*`, incluir detalhes técnicos (filtro/equipamento, carga, problema/solução/peças quando houver) e observações, valor via `formatCurrency(clienteData.valor)`, e no lugar da garantia de 90 dias e da próxima troca a linha `⏳ Validade do orçamento: 7 dias` (SEM garantia e SEM próxima troca). **Serviço Realizado** → manter `🛠️ *RELATÓRIO DE SERVIÇO TÉCNICO*` com garantia de 90 dias e, para Troca de areia, a próxima troca (+18 meses); tipos simples/Limpeza mantêm o template padrão atual. (c) Trocar TODAS as exibições de valor de `.toFixed(2)` por `formatCurrency(...)`: resumo do Passo 3 (~linha 829 `Valor: ...`), template técnico (~linha 398 `Valor Total`), template limpeza (~linha 435 `Valor`), e as peças (`R$ ${peca.valor.toFixed(2)}` em ~linhas 380-386 do template e na lista/total do Passo 2 ~linhas 742/750). (d) Substituir o bloco final `window.open('https://wa.me/55...')` (~linhas 447-449) por `await compartilharRelatorio({ phone: clienteData.telefone, textoLimpo: message, textoComLink: message, photoUrl: null })` (avulso não tem foto; `textoLimpo===textoComLink`). Tratar o `ShareOutcome`: em `status:'error'` exibir `toast.error`; em `'cancelled'` não exibir nada; demais casos sucesso silencioso ou `toast.success` leve. (e) Adicionar estado `isSharing` (`useState(false)`) e `disabled={isSharing}` no(s) botão(ões) de envio, setando `true` antes e `false` no `finally`, para evitar clique duplo.
      Files: `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa\src\components\ClienteAvulsoModal.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` — sem erro novo no arquivo; `npx eslint src/components/ClienteAvulsoModal.tsx` — não aumenta vs. baseline e o warning `FileText`/`formatCurrency` não-usado não aparece (ambos agora usados). Code-review: nenhum `.toFixed(2)` de moeda restante no arquivo (`grep` apenas como checagem de apoio, não como verificação final); `shareReport.ts` não foi modificado.

- [ ] 8. Verificação final de empacotamento.
      Rodar o build do app para confirmar que todas as mudanças empacotam sem erro de compilação/módulo.
      Files: (nenhum — apenas verificação)
      Verify: a partir de `c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia1\apps\pwa`, `npm run build` conclui com sucesso (gera `.next`); em seguida `npx eslint src/components/Sidebar.tsx src/components/PiscineiroProfileWidget.tsx src/components/ClienteAvulsoModal.tsx src/lib/currency.ts` não mostra problema NOVO além do baseline documentado, e `npx tsc --noEmit -p tsconfig.json` não lista mais os erros de `ClienteAvulsoModal.tsx(322-324)` nem qualquer erro novo nos arquivos tocados. NÃO editar `apps/pwa/.next/**`.

---

## Lacunas / suposições registradas

- **UX não coberta (toggle × agendamento):** o pedido não detalha se um Orçamento pode ser agendado. Decisão (opção mais simples): o Orçamento usa o mesmo formulário, mas o agendamento (`serviceMode==='schedule'`) continua pertencendo ao modo Serviço Realizado; para Orçamento, gerar e persistir sem depender de `scheduledDate`. Isso não quebra o fluxo de agendamento existente. Se o reviewer quiser esconder os radios de modo quando `modo==='orcamento'`, é um ajuste cosmético de baixo risco.
- **Faturamento de Serviço Realizado:** hoje nenhum avulso entra no faturamento porque o modal nunca grava `status='paid'`. O escopo da fatia manda gravar `status='paid'` no modo Serviço Realizado (item 6) para conectar ao `useBilling`; isso é uma mudança de comportamento desejada e explícita no escopo, não uma regressão.
- **Validação do campo `valor` no Passo 3:** permanece obrigatória nos dois modos (o valor orçado faz sentido para o orçamento). Só mudam texto do botão, efeitos colaterais e mensagem.
- **Sem testes automatizados no app:** a verificação de comportamento (ramificação de persistência/mensagem) é por `tsc`/`eslint`/`build` + inspeção/code-review dos trechos, pois `apps/pwa` não possui suíte de testes e o `next build` ignora erros de tipo/lint por configuração.
