# Página dedicada "Solicitar Produtos" com botão no roteiro do dia

Cria uma tela dedicada (`/dashboard/solicitar-produtos/[clientId]`) que replica a lógica do passo 4 do `VisitForm` fora do fluxo de relatório de visita, acionada por um botão novo "SOLICITAR PRODUTOS" no card expandido do `DailyRouteWidget`. A tela respeita o requisito crítico do usuário: ao abrir, busca o pedido em aberto do cliente e, se existir, pré-carrega os produtos, marca-os como "já no pedido" e atualiza a mesma request ao enviar, em vez de criar outra. A UI foi reescrita em lista compacta com controles `+`/`−` por produto, substituindo os cards aninhados. Para a persistência do update foi adicionada a função retrocompatível `updateRequestProducts` ao hook `useProductRequests`, sem tocar nas assinaturas existentes.

Watch for: o caminho de criação (quando NÃO há pedido em aberto) redireciona para `/dashboard` mesmo quando o insert falha no banco, porque `createRequest` engole o erro e não devolve status de sucesso (confirmed). Fora isso, o requisito anti-duplicação e a preservação do passo 4 do `VisitForm` estão corretos.

**Verdict**: APPROVED

## High-level view

A lógica anti-duplicação pedida pelo usuário está íntegra: `getActiveRequestForClient` é chamado na montagem, e quando há pedido `pending`/`approved` a tela guarda `activeProductRequestId` e envia por `updateRequestProducts` (update na mesma linha), nunca criando uma segunda request. O mapeamento do pedido anterior tolera tanto o formato novo (`products`) quanto o legado (`items`) e casa por `id` ou por nome.

O hook ganhou uma única função nova, `updateRequestProducts`, aditiva: `createRequest`, `getActiveRequestForClient`, `updateStatus` e os aliases do `return` ficaram intactos. A função devolve `boolean` e não altera `status`, preservando o estado do pedido em aberto como pedido o requisito.

A integração com o `DailyRouteWidget` é limpa: uma prop nova `onRequestProducts` foi adicionada à assinatura do `SortableClientCard` e passada nas duas instâncias (pendentes e concluídos); os botões existentes e os handlers `handleCheckout`/`handleFinalize` não foram alterados.

A única inconsistência de comportamento está no `handleSubmit`: o caminho de update respeita o retorno booleano antes de navegar, mas o caminho de criação navega incondicionalmente porque `createRequest` não sinaliza falha. O passo 4 do `VisitForm` e o schema do banco não foram tocados; `apps/owner` e `apps/super-admin` ficaram fora do diff.

<details>
<summary>Issues (2)</summary>

1. **Navegação pós-create ignora falha** — no caminho de criação (`!activeProductRequestId`), `handleSubmit` navega para `/dashboard` mesmo se o insert falhar, pois `createRequest` captura o erro internamente e retorna `undefined`, deixando `ok` em `true`. Fazer `createRequest` devolver `boolean` (ou lançar) e condicionar a navegação ao sucesso, igualando o caminho de update.
2. **Item legado fora do catálogo some ao pré-carregar** — produtos de um pedido em aberto que não casem por `id` nem por nome com `STANDARD_PRODUCTS` são descartados silenciosamente e não reaparecem na lista. Verificar se há pedidos legados com itens ad-hoc em produção; se houver, exibir/tratar esses itens em vez de ignorá-los.

</details>

<details>
<summary>Details</summary>

### Lógica de pedido em aberto (requisito anti-duplicação)

No `useEffect` com dep `[clientId]`, a tela chama `getActiveRequestForClient(clientId)`, que filtra por `tenant_id`, `client_id` e `status in ('pending','approved')` e pega o mais recente. Havendo request, guarda `activeProductRequestId`, e no envio o `handleSubmit` entra no ramo de update (`update({ products, ...notes }).eq('id', requestId)`, sem mexer em `status`), nunca criando uma segunda request. O requisito "não pedir duas vezes a mesma coisa" é preservado.

O mapeamento do pedido anterior casa cada item por `id` (via `STANDARD_PRODUCTS`) ou, na ausência de `id`, por nome normalizado, aceitando o formato novo (`products`) e o legado (`items`). Itens que não casam com nenhum produto padrão são descartados silenciosamente: um pedido antigo com produto fora do catálogo não reapareceria na tela (possible — só importaria se existissem pedidos legados com itens ad-hoc; verificar se há registros assim em produção).

### Assimetria de navegação entre update e create

```tsx
let ok = true;
if (activeProductRequestId) {
  ok = await updateRequestProducts(activeProductRequestId, selectedProducts, notes || undefined);
} else {
  await createRequest({ ... });   // retorno ignorado
}
if (ok) router.push('/dashboard');
```

`updateRequestProducts` devolve `false` em erro e o `if (ok)` segura a navegação — correto. Já `createRequest` (código pré-existente, não alterado nesta tarefa) captura qualquer erro internamente, dispara `toast.error` e retorna `undefined`; não lança. Como o ramo de create não atribui o retorno a `ok`, `ok` permanece `true` e a tela redireciona para `/dashboard` mesmo quando o insert no banco falhou (confirmed). O usuário vê um toast de erro e, ao mesmo tempo, é levado de volta ao dashboard como se tivesse dado certo — sinal contraditório.

Não há corrupção nem duplicação de dados (nada é inserido quando o insert falha, e o caminho que poderia duplicar é o update, que está correto), por isso o veredito não bloqueia. A correção é barata: fazer `createRequest` devolver `boolean` (ou propagar o erro) e condicionar o `router.push` ao sucesso, espelhando o ramo de update. O `try/catch` em volta já está pronto para o caso de `createRequest` passar a lançar.

### UI em lista e integração com o DailyRouteWidget

A lista cumpre o requisito: `STANDARD_PRODUCTS` renderizado em `<li>` compactos (`px-3 py-2.5`), nome à esquerda, controle `[−] qtd [+]` à direita com botões `h-10 w-10` adequados ao toque, linha destacada quando `quantity > 0` e badge "já no pedido" quando o id veio do pedido anterior. Busca por nome e campo de observações opcionais completam a tela. Não há mais cards aninhados.

No `DailyRouteWidget`, a prop `onRequestProducts` foi adicionada à assinatura de `SortableClientCard` e ligada nas duas chamadas (lista de pendentes e de concluídos) a `router.push('/dashboard/solicitar-produtos/' + client.id)`, reaproveitando o `router` já existente. O botão novo usa `e.stopPropagation()` para não disparar o toggle do card e copia o visual do `REGISTRAR VISITA`. Os botões e handlers existentes não mudaram.

### Escopo e evidência de build

`VisitForm.tsx` e `apps/pwa/src/lib/products.ts` não aparecem no diff (`git diff main --stat`): o passo 4 do relatório está preservado e a duplicata pré-existente de `hipoclorito` em `STANDARD_PRODUCTS` é anterior a esta tarefa, fora de escopo. O diff não toca `apps/owner`, `apps/super-admin` nem o schema do banco.

A nota em `plan.md` registra `npx tsc --noEmit` sem erros novos nos três arquivos alterados (os 15 erros são pré-existentes em arquivos não tocados) e `npm run build --workspace @piscineiro/pwa` compilando com a rota `/dashboard/solicitar-produtos/[clientId]` emitida; a única falha é o passo standalone (`EINVAL: copyfile`), ambiental do Windows. A evidência exigida (tsc + build) está presente.

</details>

<details>
<summary>File map</summary>

- `apps/pwa/src/app/dashboard/solicitar-produtos/[clientId]/page.tsx` — nova página dedicada ('use client'): carrega cliente, pré-carrega pedido em aberto, lista compacta com +/−, envia via update ou create.
- `apps/pwa/src/components/DailyRouteWidget.tsx` — nova prop `onRequestProducts` e botão "SOLICITAR PRODUTOS" no card expandido; ligada nas duas instâncias do card.
- `apps/pwa/src/hooks/useProductRequests.ts` — nova função aditiva `updateRequestProducts(requestId, products, notes?)`; assinaturas existentes intactas.
- `.agents/tasks/plan.md` — plano e nota de verificação (tsc/build).

Diff completo: `git diff main` a partir de `c:\dev\piscineiro-mestre\.worktrees\solicitar-produtos`.

</details>
