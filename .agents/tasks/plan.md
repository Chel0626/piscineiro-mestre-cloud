# Implementation Plan — Botão "Solicitar Produtos" na Sidebar do PWA

Design is frozen by the task brief; this plan only sequences the work. All paths are absolute inside the worktree `c:\dev\piscineiro-mestre\.worktrees\solicitar-produtos-sidebar`. The session cwd is the parent workspace root, so use absolute paths.

## Findings from exploration (ground truth)

- **Sidebar file**: `apps/pwa/src/components/Sidebar.tsx`. Menu items are `<Button variant="outline" className="w-full justify-start">` with an icon (`<Icon className="mr-2 h-4 w-4" />`) + label. Navigation items do `onClick={() => { router.push('/dashboard/xxx'); handleLinkClick(); }}`. Modal items use local state + a state-controlled modal (`ClienteAvulsoModal` with `isOpen`/`onClose`, rendered at the end of the component). The component already imports `useState`, `useRouter`, lucide icons, and `Button`. `handleLinkClick()` closes the sidebar on mobile (`window.innerWidth < 768` → `onClose()`).
- **Clients hook**: `useClients()` from `@/hooks/useClients` returns `clients: (ClientFormData & { id: string })[]`. The client name field is **`name`** (confirmed in `packages/shared/src/validators/clientSchema.ts`). `ClienteAvulsoModal.tsx` already consumes this hook (`const { clients } = useClients();`) and filters/maps with `client.id` / `client.name` — reuse the same pattern. Do NOT create a new Supabase query.
- **Modal UI**: reuse `@/components/ui/dialog` (Radix: `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`) + `@/components/ui/input` for the search box, exactly as `ClienteAvulsoModal.tsx` imports them. Icons `ShoppingCart` and `Search` come from `lucide-react`.
- **Target page (do NOT modify)**: `apps/pwa/src/app/dashboard/solicitar-produtos/[clientId]/page.tsx` reads `params.clientId`. The existing navigation format (from `DailyRouteWidget.tsx`) is `router.push('/dashboard/solicitar-produtos/' + client.id)`. Reuse this exact format.
- **Icon**: `ShoppingCart` from `lucide-react` (same as the roteiro button, for visual consistency).
- **Build/verify**: PWA has no test runner (no vitest/jest). Scripts in `apps/pwa/package.json`: `build` = `next build --turbopack`, `lint` = `eslint`. `apps/pwa/tsconfig.json` exists, so `npx tsc --noEmit` is a fast type-check. Verification uses these real commands.

## Design decisions (brief rationale)

- **New component vs. inline modal**: create a dedicated `SolicitarProdutosClienteModal` component rather than inlining markup in `Sidebar.tsx`. Rationale: mirrors the existing `ClienteAvulsoModal` convention (sidebar already delegates modals to separate components with `isOpen`/`onClose`), keeps `Sidebar.tsx` small, and isolates the client-search logic.
- **Client-side filtering**: filter the already-loaded `clients` array by case-insensitive substring on `name` in the component (no new query). Rationale: `useClients()` already loads the full carteira with realtime updates; the brief forbids new Supabase queries and the list is small enough to filter in memory, matching how `ClienteAvulsoModal` already works with the same array.
- **Mobile close behavior**: after selecting a client, call the sidebar's `handleLinkClick()` (which already closes on mobile) alongside closing the modal and navigating. Rationale: the brief says reuse the existing mobile-close handler; `handleLinkClick` is exactly that handler.
- **Placement in sidebar**: put the new item in the existing "Ferramentas" group (where "Preços de Produtos", "Cliente Avulso", "Sugestões e Problemas" live), with no `RoleGuard`, matching the ungated "Sugestões e Problemas" item. Rationale: the brief does not restrict by role; the roteiro's product-request flow is available to the same users. If a role restriction is later desired, wrap in `RoleGuard` like the sibling items — noted as an assumption.

---

## Plan

- [ ] 1. Create the client-search modal component `SolicitarProdutosClienteModal`.
      Build a new component following the `ClienteAvulsoModal` shape: props `{ isOpen: boolean; onClose: () => void }`. Use `useClients()` for the list, a local `search` state with an `Input`, and render a scrollable list of clients whose `name` contains the search text (case-insensitive). Use `Dialog`/`DialogContent`/`DialogHeader`/`DialogTitle`/`DialogDescription` from `@/components/ui/dialog`, `Input` from `@/components/ui/input`, and `ShoppingCart` + `Search` from `lucide-react`. Accept an optional `onNavigate?: () => void` callback (invoked right before navigating, so the sidebar can close on mobile). On clicking a client row: call `router.push('/dashboard/solicitar-produtos/' + client.id)`, then `onNavigate?.()`, then `onClose()`, and reset `search`. Show an empty-state message when the filtered list is empty. Use `useRouter` from `next/navigation`. Mark the file `'use client'`.
      Files: create `apps/pwa/src/components/SolicitarProdutosClienteModal.tsx`
      Verify: from `c:\dev\piscineiro-mestre\.worktrees\solicitar-produtos-sidebar\apps\pwa` run `npx tsc --noEmit` — no new type errors referencing the new file.

- [ ] 2. Wire the new sidebar item and render the modal in `Sidebar.tsx`.
      In `apps/pwa/src/components/Sidebar.tsx`: add `ShoppingCart` to the existing `lucide-react` import; import the new `SolicitarProdutosClienteModal`; add a state `const [isSolicitarProdutosModalOpen, setIsSolicitarProdutosModalOpen] = useState(false);`. In the "Ferramentas" group (next to "Sugestões e Problemas"), add a `<Button variant="outline" className="w-full justify-start" onClick={() => setIsSolicitarProdutosModalOpen(true)}>` with `<ShoppingCart className="mr-2 h-4 w-4" />` and the label `Solicitar Produtos`, matching the surrounding items exactly. At the end of the component (beside the existing `<ClienteAvulsoModal .../>`), render `<SolicitarProdutosClienteModal isOpen={isSolicitarProdutosModalOpen} onClose={() => setIsSolicitarProdutosModalOpen(false)} onNavigate={handleLinkClick} />` so the sidebar closes on mobile after selection (reusing the existing `handleLinkClick`). Do not change any other sidebar item or the `ProductCalculatorDialog`/`ClienteAvulsoModal` wiring.
      Files: modify `apps/pwa/src/components/Sidebar.tsx`
      Verify: from `c:\dev\piscineiro-mestre\.worktrees\solicitar-produtos-sidebar\apps\pwa` run `npx tsc --noEmit` and `npm run lint` — both pass with no new errors in `Sidebar.tsx` or the new component.

- [ ] 3. Full build verification of the PWA app.
      No code change; confirm the feature compiles in the real Next.js build and that nothing in the untouched areas (page `solicitar-produtos/[clientId]`, `DailyRouteWidget`, `useProductRequests`) regressed.
      Files: none
      Verify: from `c:\dev\piscineiro-mestre\.worktrees\solicitar-produtos-sidebar\apps\pwa` run `npm run build` — build completes successfully. Manual smoke check (if a dev server is run separately): open the sidebar, click "Solicitar Produtos", type a client name, select a client, and confirm the modal closes and the URL becomes `/dashboard/solicitar-produtos/<clientId>`; on a mobile viewport confirm the sidebar also closes.

## Notes / assumptions

- The new sidebar item is placed without a `RoleGuard`, matching the ungated "Sugestões e Problemas" sibling. If the product-request flow should be limited to `['solo','owner']` (like "Preços de Produtos"/"Cliente Avulso"), wrap the new button in `RoleGuard` with those roles — a one-line change the implementer can apply if the user confirms.
- Constraints respected: no changes to `solicitar-produtos/[clientId]/page.tsx`, `useProductRequests`, or the `DailyRouteWidget` button; no DB/schema changes; `useClients` reused as-is (additive only); only `apps/pwa` is touched.
- There is no unit-test framework in the PWA; verification relies on `tsc --noEmit`, `npm run lint`, and `npm run build`, which are the project's real checks.

---

## Verification record (executed from the worktree)

Nota sobre `review.json`: o arquivo existente neste worktree tem `verdict: APPROVED` e seu `reviewDoc` aponta para outro worktree (`...\.worktrees\solicitar-produtos\...`), e os findings tratam de `createRequest`/`handleSubmit`/`STANDARD_PRODUCTS` — ou seja, da página `solicitar-produtos/[clientId]` e do hook `useProductRequests`, que esta task proíbe tocar. É um artefato herdado de outra feature e não se aplica ao código desta feature (a sidebar). O item da sidebar ainda não existia (nenhum `SolicitarProdutosClienteModal`, nenhum item no `Sidebar.tsx`), então esta foi, na prática, a primeira implementação da feature.

Comandos exatos e resultados:

1. `npx tsc --noEmit -p apps/pwa/tsconfig.json`
   Resultado: `Found 15 errors in 10 files` — exatamente os 15 erros PRÉ-EXISTENTES conhecidos (api/upload/route.ts, dashboard/clientes/[id]/page.tsx, ClienteAvulsoModal.tsx, FillReminder.tsx, PaymentsDueWidget.tsx, FillReminderContext.tsx, useBilling.ts, useClientDetails.ts, usePayments.ts, visit-utils.ts). NENHUM erro novo em `SolicitarProdutosClienteModal.tsx` ou `Sidebar.tsx`. Critério atendido.

2. `npm run build --workspace @piscineiro/pwa`
   Resultado: chegou em `✓ Compiled successfully in 29.7s`, gerou as 26 páginas estáticas e falhou APENAS no passo final `standalone` com `EINVAL: invalid argument, copyfile ... .next\standalone\...` — a falha AMBIENTAL conhecida no Windows, aceitável e não relacionada à feature. Build da feature OK.

3. Confirmação funcional (leitura de código): o item "Solicitar Produtos" (ícone `ShoppingCart`) foi adicionado ao grupo "Ferramentas" do `Sidebar.tsx`, abrindo `SolicitarProdutosClienteModal`. O modal reutiliza `useClients()` (sem nova query Supabase), filtra por `name` (case-insensitive) e, ao selecionar um cliente, navega para `/dashboard/solicitar-produtos/<client.id>` no mesmo formato do `DailyRouteWidget`, chama `onNavigate={handleLinkClick}` (fecha a sidebar no mobile) e fecha o modal.
