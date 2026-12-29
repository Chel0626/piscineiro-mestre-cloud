# Orçamentos/Avulsos page with orçamento→serviço conversion (FATIA 2)

FATIA 2 adds a dedicated `/dashboard/orcamentos` route that lists `ad_hoc_clients` rows in two tabs (Orçamentos vs Serviços realizados), and turns the sidebar item into a navigation link instead of a direct modal trigger. The core new behavior is converting an existing orçamento into a completed service: the "Marcar como Realizado" action reopens `ClienteAvulsoModal` at Step 3, pre-filled from the orçamento row and locked to "Serviço Realizado" mode, and on finalize runs an UPDATE on the same `ad_hoc_clients` id rather than inserting a new row. Because the UPDATE reuses the already-present `modo==='realizado'` side effects, the converted row gets `status='paid'`, `details.status='completed'`, a +18-month sand-change date, and a `clients` update, which makes it enter the current month's billing through `useBilling`'s existing `status='paid'` sum. No schema change; the change is confined to `apps/pwa` across three files plus plan/verification docs.

Watch for: nothing blocking. One behavioral note (confirmed): conversion overwrites `service_date` to now, which is the correct basis for billing but discards the original quote date. One cosmetic note (confirmed): the "+ Novo" button label is "Novo" rather than "+ Novo".

**Verdict**: APPROVED

## High-level view

The new page queries `ad_hoc_clients` directly (`select('*')` filtered by tenant, ordered by date) instead of extending `useClientesAvulsos`, so it can read both `details.status` for tab splitting and the full `details` payload for conversion pre-fill without touching the billing-adjacent hook. Tabs split on `details.status === 'orcamento'` vs `'completed'`; values render through `formatCurrency` from `currency.ts`; state is shown with amber "Orçamento" / green "Realizado" badges built on `ui/badge`. Loading and empty states are present.

Conversion is a true in-place UPDATE. The modal gains an optional `orcamentoParaConverter` prop that pre-fills client/service/technical fields and forces Step 3 in `realizado` mode; `handleFinalizarServico` adds an UPDATE branch keyed on `orcamentoParaConverter.id`, ordered after `existingService` and before the INSERT fallback, so the three paths stay mutually exclusive. The converted row reuses the existing realizado side effects, so billing entry, sand-change scheduling, and the `clients` update all happen without duplicated logic.

The sidebar now navigates to the route and the orphaned modal state, import, and render block were removed cleanly; the only other `ClienteAvulsoModal` consumer (`DailyRouteWidget`, via `existingService`) is independent and untouched. FATIA 1's schedule/execute toggle and the `compartilharRelatorio` share path are reused as-is, not reimplemented.

<details>
<summary>Issues (2)</summary>

1. **Quote date lost on conversion** (non-blocking) — conversion sets `service_date` to `new Date().toISOString()`, which is correct for billing-in-current-month but discards the original orçamento date. Acceptable per requirements; flag only if the quote date needs preserving.
2. **"+ Novo" label** (cosmetic) — the button reads "Novo" (Plus icon + "Novo"), not the literal "+ Novo" from the criteria. The icon supplies the "+", so this is cosmetic.

</details>

<details>
<summary>Details</summary>

## Data source: direct query over hook extension

The page queries `ad_hoc_clients` directly with `select('*').eq('tenant_id', tenant.id).order('service_date', { ascending:false })` rather than widening `useClientesAvulsos`, which exposes neither `details` nor top-level `status` and feeds `useClientesAvulsosMes`. The direct query carries both the display fields and the full conversion payload in one fetch, and `fetchOrcamentos()` re-runs on modal close so the list refreshes after a conversion, leaving the billing-adjacent hook untouched.

Tab splitting is purely client-side on the fetched rows: `orcamentos = details?.status === 'orcamento'`, `realizados = details?.status === 'completed'`. Rows whose `details.status` is `'scheduled'` (the FATIA 1 schedule path) appear in neither tab, which is consistent with the two-tab scope and not a regression.

## Conversion is an in-place UPDATE, not a new row (confirmed)

The acceptance-critical requirement — convert must UPDATE the same id and not insert — holds. `handleFinalizarServico` builds one `docData` object, then dispatches on three mutually exclusive branches in this order: `existingService` (unchanged FATIA 1 finalize), then `orcamentoParaConverter` (new: `update(docData).eq('id', orcamentoParaConverter.id)`), then the INSERT fallback. Since conversion forces `modo='realizado'`, `docData` carries `status: 'paid'` at the top level and `details.status: 'completed'`, and the `nextSandChange` (+18 months) plus the `clients` row update both run earlier in the same handler under the same `modo === 'realizado'` guard. No conversion-specific side-effect logic was duplicated.

```
"Marcar como Realizado" (orçamento card)
        │  setModalState({ open:true, orcamento: row })
        ▼
ClienteAvulsoModal  orcamentoParaConverter=row
   pre-fill (flat + details.*), serviceMode='execute', modo='realizado', step=3
        │  finalizar
        ▼
UPDATE ad_hoc_clients WHERE id = row.id
   status='paid', details.status='completed', nextSandChange(+18m), clients update
        │  onClose → fetchOrcamentos()
        ▼
row now matches 'completed' → moves to "Serviços realizados" tab
   useBilling realtime/refetch sums service_value WHERE status='paid' in month
```

The technical fields on conversion are read from the row's `details` JSON (`equipamento`, `cargaUtilizada`, `pecasUtilizadas`, `problemaIdentificado`, `solucaoAplicada`), which is where FATIA 1 persists them — correct source, not the flat columns.

## Billing entry (confirmed)

`useBilling` computes `recebimentosAvulsos` by summing `ad_hoc_clients.service_value` where top-level `status='paid'` and `service_date` falls within the current month. The conversion writes `status='paid'` and resets `service_date` to `new Date().toISOString()`, so the converted value lands in the current month's total. Resetting `service_date` to the completion moment discards the original quote timestamp — it is not retained anywhere on the row. Within the stated requirements this is acceptable; flag it only if the quote date needs preserving.

## Step/mode handling across reopens (confirmed)

The page renders a single `ClienteAvulsoModal` driven by `{ open, orcamento }` state, so "+ Novo" (orcamento=null) and "Marcar como Realizado" (orcamento=row) toggle the same instance. The open-effect keys on `orcamentoParaConverter`, setting `currentStep` to 3 for conversion and 1 otherwise, and the pre-fill effect keys on the same deps, so each reopen re-derives step and form state correctly. `handleClose` resets the form fields and mode back to defaults; it does not reset `currentStep`, but the open-effect reasserts the step on the next open, so there is no stale-step leak between a conversion and a subsequent "+ Novo".

## Backward compatibility (confirmed)

The new-from-scratch path is preserved: with neither `existingService` nor `orcamentoParaConverter`, the modal still starts at Step 1, resets the form, and finalizes via INSERT. The `existingService` finalize path used by `DailyRouteWidget` is unchanged — its branch runs first and its effect still forces `execute`/`realizado`. The sidebar edit removed the `ClienteAvulsoModal` import, the `isClienteAvulsoModalOpen` state, and the bottom render block; nothing else in `Sidebar` referenced them, and the only other consumer is `DailyRouteWidget`, which is independent. `SolicitarProdutosClienteModal` and the other sidebar items are left intact.

## FATIA 1 reuse (confirmed)

The schedule/execute `serviceMode` and the `compartilharRelatorio`-based WhatsApp share from FATIA 1 are reused unchanged; the diff adds no new share or formatting logic. Currency everywhere flows through `formatCurrency` from `currency.ts`, including the card value and the page, so BRL formatting is consistent and no raw-dot values are introduced.

## Constraints and verification evidence (confirmed)

The diff touches only `apps/pwa/src/app/dashboard/orcamentos/page.tsx` (new), `apps/pwa/src/components/ClienteAvulsoModal.tsx`, `apps/pwa/src/components/Sidebar.tsx`, and the two task docs. No SQL/schema change, no `apps/owner` or `apps/super-admin` edits, nothing under `.next/**`. All FATIA 2 commits are authored by `michelhm91@gmail.com`.

`verificacao-fatia2.md` records `tsc --noEmit` at exit 1 with 13 errors, each enumerated and located in untouched files (upload route, clientes detail page, FillReminder, PaymentsDueWidget, FillReminderContext, useBilling, useClientDetails, usePayments, visit-utils) — none in the three touched files, so no new type errors. The build reaches "Compiled successfully" and "Generating static pages (27/27)" (baseline 26 + the new route), with `/dashboard/orcamentos` present in the routes manifest, and the trailing `EINVAL` standalone-copy error is the documented Windows/worktree quirk, not a code failure. Evidence is present, specific, and consistent with the diff.

</details>

<details>
<summary>File map</summary>

- `apps/pwa/src/app/dashboard/orcamentos/page.tsx` (new) — two-tab list page, badges, BRL values, loading/empty states, "+ Novo" and "Marcar como Realizado" opening a single `ClienteAvulsoModal`.
- `apps/pwa/src/components/ClienteAvulsoModal.tsx` — adds optional `orcamentoParaConverter` prop, Step-3 pre-fill in `realizado` mode, and an in-place UPDATE branch in `handleFinalizarServico`.
- `apps/pwa/src/components/Sidebar.tsx` — item now navigates to `/dashboard/orcamentos`; removed orphaned modal import/state/render.
- `.agents/tasks/plan-fatia2.md`, `.agents/tasks/verificacao-fatia2.md` — plan and verification evidence.

Full diff: `git -C c:\dev\piscineiro-mestre\.worktrees\orcamentos-fatia2 diff prod/feature/owner-dashboard-setup...HEAD`

</details>
