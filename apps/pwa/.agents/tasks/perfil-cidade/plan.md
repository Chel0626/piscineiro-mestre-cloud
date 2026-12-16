# Implementation Plan — Perfil: sidebar refresh + cidade/estado padronizados

Worktree (all absolute paths below live here): `c:\dev\piscineiro-mestre\.worktrees\perfil-cidade`
App: `apps/pwa` (Next.js 15 App Router, React 19, TS). Alias `@/*` -> `./src/*`. UI em português; identificadores em inglês.
Shell: Windows PowerShell — encadeie comandos com `;` (não `&&`). Rode `npm` a partir da raiz do worktree.
Escopo: NÃO tocar `apps/owner` nem `apps/super-admin`. NÃO alterar o banco. NÃO fazer push.

## Decisões de design (já fechadas; registradas aqui para o implementador)

- **Refresh do sidebar (Melhoria 1):** o `AppLayout` persiste entre rotas `/dashboard/*` (confirmado em `apps/pwa/src/components/AppLayout.tsx`: `Sidebar` é renderizado uma vez dentro de `AppLayoutInner`, e `/dashboard` e `/dashboard/perfil` são ambas `isProtectedRoute`). Logo o `PiscineiroProfileWidget` NÃO remonta ao navegar de volta do perfil por client-side navigation; o `useEffect([user])` roda só uma vez e exibe dados cacheados. Correção escolhida: extrair o fetch para uma função `loadProfile` reutilizável e dispará-la (a) no mount/quando `user` muda, (b) em `window` `focus` e `document` `visibilitychange` (voltar à aba), e (c) quando `pathname` (via `usePathname` do `next/navigation`) muda para uma rota `/dashboard` — este terceiro gatilho cobre a navegação SPA perfil→dashboard, em que o foco da janela nunca muda. Sem polling. Listeners removidos no cleanup do `useEffect`.
- **Estado + Cidade (Melhoria 2):** campo único `city` vira dois campos padronizados: `state` (UF, ex. `'SP'`) + `city` (nome, ex. `'Indaiatuba'`).
  - **UF:** lista estática das 27 UFs (`sigla` + `nome`) num novo módulo `apps/pwa/src/lib/brazilStates.ts`. As UFs são fixas; lista estática evita uma dependência de rede para o primeiro campo e simplifica o render. (A tarefa autoriza explicitamente a lista estática.)
  - **Cidade:** autocomplete que busca os municípios da UF selecionada na API pública do IBGE `https://servicodados.ibge.gov.br/api/v1/localidades/estados/{UF}/municipios` (grátis, sem chave; retorna array de `{ id, nome }`). Enquanto nenhuma UF estiver selecionada, o campo cidade fica desabilitado com placeholder pedindo escolher o estado primeiro.
  - **Combobox:** o projeto NÃO tem `cmdk`/`command` nem `Popover` em `apps/pwa/src/components/ui` (só existe `select.tsx` Radix). Escolha: implementar um combobox de cidade leve e próprio (input de texto com dropdown filtrado) dentro do `PiscineiroSetupForm`, no estilo Radix+Tailwind do app (reutilizando classes do `Input` e tokens `bg-popover`/`text-popover-foreground` já usados em `select.tsx`). A UF usa o `Select` Radix existente (`@/components/ui/select`). Evita adicionar dependência nova (`cmdk`).
  - **Fallback de API:** se o fetch do IBGE falhar ou estiver carregando, o usuário ainda consegue digitar a cidade livremente (o input aceita texto arbitrário); a lista só enriquece a seleção. Falha de rede nunca bloqueia o salvamento. Mostrar estado de loading/erro discreto no campo.
- **Persistência:** gravar `city` (texto) e `state` (UF, texto) em `profiles`. A coluna `state` ainda NÃO existe no banco — o usuário vai rodar o SQL. O upsert deve ser escrito de forma que, se a coluna `state` não existir, o erro apareça num toast claro (comportamento atual do `catch`), sem quebrar silenciosamente os outros campos. **Salvar `state` só funciona depois que o usuário rodar `migration.sql`.**

## Itens (ordenados por dependência)

- [ ] 1. Criar o arquivo de migração SQL idempotente (apenas documento; não executar).
      Conteúdo exato: `alter table public.profiles add column if not exists state text;`
      Files: `apps/pwa/.agents/tasks/perfil-cidade/migration.sql`
      Verify: abrir o arquivo e confirmar que contém a instrução `add column if not exists state text`. (Não há execução de SQL; o usuário roda manualmente.)

- [ ] 2. Criar a lista estática de UFs do Brasil.
      Exportar `brazilStates: { sigla: string; nome: string }[]` com as 27 UFs (26 estados + DF) ordenadas por `nome`, e um helper `isValidUf(uf: string): boolean`. Identificadores em inglês.
      Files: `apps/pwa/src/lib/brazilStates.ts`
      Verify (raiz do worktree): `npx tsc --noEmit -p apps/pwa/tsconfig.json` — sem erro novo.

- [ ] 3. Atualizar o schema zod para incluir `state` e manter `city`.
      Adicionar `state: z.string().min(2, 'Selecione o estado').optional().or(z.literal(''))` ao `piscineiroProfileSchema`, mantendo `city` como está (opcional). Manter o nome do tipo exportado `PiscineiroProfile`.
      Files: `apps/pwa/src/lib/schemas/piscineiroSchema.ts`
      Verify (raiz do worktree): `npx tsc --noEmit -p apps/pwa/tsconfig.json` — sem erro novo. O `tsc` pode apontar os consumidores (itens 4–6); ficam limpos ao fim do item 6.

- [ ] 4. Substituir o campo único "Cidade de atuação" por UF (Select) + Cidade (combobox com autocomplete IBGE) no formulário.
      No `PiscineiroSetupForm.tsx`: adicionar `state` aos `defaultValues` e ao `form.reset` do `useEffect([initialData])`. Trocar o `FormField` de `city` por dois campos: (a) `state` usando `Select` de `@/components/ui/select` populado com `brazilStates` (item 2); (b) `city` como combobox próprio — `Input` controlado + dropdown filtrado dos municípios. Ao selecionar/alterar a UF, buscar municípios de `https://servicodados.ibge.gov.br/api/v1/localidades/estados/{UF}/municipios` (usar `fetch` com `AbortController` no cleanup do `useEffect` que depende de `state`), guardar em estado local, mostrar loading e, em erro, permitir digitação livre (não bloquear). Enquanto `state` vazio, desabilitar o campo cidade com placeholder "Selecione o estado primeiro". Ao trocar de UF, limpar a cidade atual. Manter o estilo Radix+Tailwind (classes do `Input`/`select.tsx`).
      Files: `apps/pwa/src/components/PiscineiroSetupForm.tsx`
      Verify (raiz do worktree): `npx tsc --noEmit -p apps/pwa/tsconfig.json` — sem erro novo; `npm run lint --workspace @piscineiro/pwa` — sem erro novo.

- [ ] 5. Incluir `state` no upsert e no mapeamento de carga do perfil nos DOIS consumidores do formulário.
      Mesmo padrão em ambos os arquivos: ao carregar o perfil, mapear `state: data.state ?? ''` no objeto passado como `initialData`/`currentProfile`; no `dbProfile` do `upsert`, adicionar `state: profile.state || null`. Manter o tratamento de erro existente (toast com `error.message`) para que a ausência da coluna `state` no banco gere um toast claro sem quebrar silenciosamente. Em `dashboard/perfil/page.tsx` também atualizar o `setCurrentProfile` pós-save para incluir `state`.
      Files: `apps/pwa/src/app/dashboard/perfil/page.tsx`, `apps/pwa/src/app/setup-piscineiro/page.tsx`
      Verify (raiz do worktree): `npx tsc --noEmit -p apps/pwa/tsconfig.json` — sem erro novo; `npm run lint --workspace @piscineiro/pwa` — sem erro novo.

- [ ] 6. Fazer o `PiscineiroProfileWidget` exibir cidade + estado e refazer o fetch em foco/visibilidade/rota.
      No `PiscineiroProfileWidget.tsx`: (a) mapear `state: data.state ?? ''` no objeto `profile` e exibir "{city} - {state}" quando ambos existirem (ex. "Indaiatuba - SP"), caindo para só `city` se não houver `state`, nos dois pontos onde hoje mostra `profile.city` (resumo e bloco `MapPin`). (b) Extrair o fetch para uma função `loadProfile` memoizada (`useCallback` dependente de `user`); chamá-la no mount/quando `user` muda; registrar listeners `window` `focus` e `document` `visibilitychange` (refetch quando `document.visibilityState === 'visible'`) e removê-los no cleanup; adicionar um `useEffect` que, via `usePathname()` de `next/navigation`, refaz o fetch quando `pathname` muda para uma rota iniciada por `/dashboard`. Sem polling.
      Files: `apps/pwa/src/components/PiscineiroProfileWidget.tsx`
      Verify (raiz do worktree): `npx tsc --noEmit -p apps/pwa/tsconfig.json` — sem erro novo; `npm run lint --workspace @piscineiro/pwa` — sem erro novo.

- [ ] 7. Verificação final de build e checagem manual do fluxo.
      Files: (nenhum — verificação)
      Verify (raiz do worktree): `npm run build --workspace @piscineiro/pwa` conclui sem erro e gera as rotas `/dashboard`, `/dashboard/perfil` e `/setup-piscineiro`. Checagem manual (requer o usuário ter rodado `migration.sql`): selecionar estado → campo cidade habilita e autocompleta municípios da UF; salvar em `/dashboard/perfil` → voltar ao `/dashboard` → o widget do sidebar reflete nome, telefone, cidade - UF e foto sem reload manual. Se o IBGE estiver indisponível, ainda é possível digitar a cidade e salvar.

## Notas e lacunas

- A gravação de `state` depende do usuário rodar `apps/pwa/.agents/tasks/perfil-cidade/migration.sql` no Supabase. Antes disso, salvar um estado pode retornar erro (coluna inexistente) — por isso o upsert mantém o toast de erro claro; os demais campos continuam a ser enviados no mesmo upsert, então o comportamento é "falha com mensagem", não quebra silenciosa.
- `uploadAvatar` e o fluxo de foto já funcionam e não são alterados.
- Não há framework de testes no `apps/pwa` (apenas `lint` e `build`); a verificação usa `tsc --noEmit`, `lint` e `build`, mais a checagem manual do fluxo — alinhado aos planos anteriores do repo (`perfil-f1/plan.md`).
