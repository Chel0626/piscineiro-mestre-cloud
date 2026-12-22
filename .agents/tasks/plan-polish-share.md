# Implementation Plan — Polish (Bloco A) + Web Share (Bloco B)

Worktree root (all paths ABSOLUTE): `c:\dev\piscineiro-mestre\.worktrees\polish-share`
Stack: npm workspaces, Next.js 15 / React 19 / TypeScript, Supabase; Windows + pwsh. Toasts via `sonner`.

Both blocks are INDEPENDENT (no shared files). Bloco A touches `lib/products.ts`, `components/DailyRouteWidget.tsx`, and `app/dashboard/solicitar-produtos/[clientId]/page.tsx`. Bloco B creates `lib/shareReport.ts` and touches `components/VisitForm.tsx` and `app/dashboard/relatorios/page.tsx`. Either block may be implemented first. Designs are FROZEN — these items only sequence the approved design.

## Verification commands (used by multiple items below)

- TYPECHECK: `npx tsc --noEmit -p apps/pwa\tsconfig.json` run from the worktree root. There are 15 PRE-EXISTING errors in files NOT touched by this plan; they do not count. Pass criterion = NO NEW errors in any file this plan creates or modifies.
- BUILD: `npm run build --workspace @piscineiro/pwa` run from the worktree root. Must reach `Compiled successfully`. The later standalone/EINVAL step fails on Windows for ENVIRONMENTAL reasons and is ACCEPTABLE — it does not indicate a code failure.
- Run commands with `cwd` = `c:\dev\piscineiro-mestre\.worktrees\polish-share`.

---

# Bloco A — Polimento de Solicitar Produtos

Confirmed facts from the code (worktree):
- `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\lib\products.ts` — `STANDARD_PRODUCTS: ProductDefinition[]`. The three target items exist as: `{ id: 'floculante', name: 'Floculante', unit: 'ml' }`, `{ id: 'anti-espuma', name: 'Anti-Espuma', unit: 'ml' }`, `{ id: 'sal', name: 'Sal para Gerador de Cloro', unit: 'kg' }`.
- The `unit` field is consumed widely (pricing.ts, VisitForm dosage input `step={p.unit === 'l' ? 0.5 : 1}` at ~line 938 and unit label at ~954, `ClientProductManager.tsx`, `produtos/page.tsx`, `visit-utils.ts`, `CalculatorModal.tsx`). Therefore the `unit` field MUST stay in the type and data. A2 only stops RENDERING it on the solicitar-produtos page.
- The `sal` id is referenced in `VisitForm.tsx` (~lines 418-435) by the salt-generator auto-add logic, which reads/writes `selectedProductsToRequest['sal']` directly and does NOT require a `STANDARD_PRODUCTS` entry with id `sal` to function. `STANDARD_PRODUCTS.find(p => p.id === 'sal')` is only used to resolve a display name in the request-text builders (`VisitForm` ~line 667, `solicitar-produtos` page); with the entry removed these fall back to the id string, which does not break typing or build. Removing `sal` is safe and Bloco A must NOT change the auto-add logic.
- `pricing.ts` dedupes by `name` and already tolerates the duplicate `hipoclorito` row; removing three rows does not affect it.

- [ ] A3. Remove the three products from the catalog. Delete exactly these three array entries from `STANDARD_PRODUCTS`: `id: 'floculante'`, `id: 'anti-espuma'`, and `id: 'sal'` (name "Sal para Gerador de Cloro"). Leave every other entry (including the duplicated `hipoclorito` row and `tratamento-semanal`, `peroxido`) untouched. Do NOT remove the `unit` field from `ProductDefinition`. Do NOT edit the salt-generator logic in VisitForm.
      Files: `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\lib\products.ts`
      Verify: TYPECHECK (no new errors) and BUILD (`Compiled successfully`). Sequenced first so later items compile against the trimmed catalog.

- [ ] A2. Stop rendering the measure label on the solicitar-produtos page. In the product `<li>` render, remove the unit span `<span className="text-xs text-gray-500 dark:text-gray-400">{product.unit}</span>` (currently line 229) so each item shows only the name (and the "já no pedido" badge) plus the -/number/+ counter. Do NOT remove `product.unit` from the data model or any other file; do NOT change the counter, the open-request import logic, or `onClick`/handlers.
      Files: `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\app\dashboard\solicitar-produtos\[clientId]\page.tsx`
      Verify: TYPECHECK (no new errors) and BUILD (`Compiled successfully`).

- [ ] A4. Fix the confirmation button label. In the bottom confirm `<Button>` (currently line ~297), the ternary `{isSaving ? 'Enviando...' : 'Enviar Solicitação'}` must become `{isSaving ? 'Salvando...' : 'Salvar Solicitação'}` — the action saves, it does not send. Change ONLY the label text; do NOT alter `onClick={handleSubmit}`, `disabled`, or the handler. (Assumption, noted: the loading text "Enviando..." is changed to "Salvando..." for coherence with the new verb; the user asked to change "Enviar Solicitação" to "Salvar Solicitação".)
      Files: `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\app\dashboard\solicitar-produtos\[clientId]\page.tsx`
      Verify: BUILD (`Compiled successfully`). (A2 and A4 touch the same file and can be done together in one pass.)

- [ ] A1. Fix the overflowing SOLICITAR PRODUTOS button in the daily route card. In the action row `<div className="flex flex-wrap gap-2">` (line 195), the three buttons share `className="flex-1 min-w-[140px] h-12 text-sm font-bold"` (REGISTRAR VISITA ~line 197, SOLICITAR PRODUTOS ~line 210, CONCLUIR ~line 231). The SOLICITAR PRODUTOS label overflows the button width. Fix layout only: add `min-w-0` to each of the three buttons so flex children can shrink, and wrap each button's text label in `<span className="truncate">…</span>` (or apply `truncate whitespace-nowrap` to the label) while keeping the leading icon with `shrink-0`. Keep the shared sizing/padding/font identical across the three so they stay visually aligned and contained. Do NOT change `onClick`, `onRequestProducts`, navigation, `disabled`, or `variant`.
      Files: `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\components\DailyRouteWidget.tsx`
      Verify: BUILD (`Compiled successfully`). Manual visual note for the reviewer: in the expanded route card the three action buttons wrap/align consistently and no label overflows the card edge or touches "Mover Dia".

---

# Bloco B — Compartilhar relatório via Web Share API

Read first: `c:\dev\piscineiro-mestre\.agents\tasks\investigate-share-relatorio.md` (approved investigation). Confirmed facts:
- `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\components\VisitForm.tsx` → `handleSendReportWhatsApp` (starts ~line 619). Builds the message; photo URL injected at ~line 645: `if (data.photo_url) message += \n📸 Foto da Piscina:\n${data.photo_url}\n`. Fallback open at ~line 651: `window.open(\`https://wa.me/55${phoneNumber}?text=...\`)`. Calls `onFinish()` after. Recipient is always `client.phone`. The trigger button is in step 6 (Sucesso) at ~line 1314, rendered only for `role === 'owner' || role === 'solo'`. Form shape keys: `departureTime, ph, cloro, alcalinidade, waterCondition, checklist, productsUsed, productsToRequest, notes, photo_url`. Type `VisitFormData` defined ~line 60.
- `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\app\dashboard\relatorios\page.tsx` → `handleSendWhatsApp(report, clientName, clientPhone)` (starts ~line 82). Recipient rule to PRESERVE: `role === 'worker'` → fetch `tenants.phone` (toast "Telefone da empresa não configurado" if missing); else → `clientPhone` (toast "Telefone do cliente não cadastrado" if missing). Phone normalized at ~line 108: `cleanPhone = targetPhone.replace(/\D/g,'')`, `formattedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55'+cleanPhone`. Photo URL injected at ~line 135. Opens `https://api.whatsapp.com/send?phone=${formattedPhone}&text=...`. Bank shape keys: `departure_time, ph, chlorine, alkalinity, water_condition, checklist, products_used, products_to_request, description, photo_url, date`. `report`/client state are `any`.
- Photo bucket is PUBLIC (`diagnostics`/`pool-photos/`, `getPublicUrl`) so `fetch(photoUrl).blob()` is viable; fallback with link is still mandatory.

- [ ] B1. Create the single, React-free share source module. Create `shareReport.ts` exporting:
      (a) A normalized input type, e.g. `ReportMessageInput` with keys: `clientName, date (Date|string), departureTime?, ph?, cloro?, alcalinidade?, waterCondition?, checklist?, productsUsed?, productsToRequest?, notes?, photoUrl?`. Export it for both callers.
      (b) `buildReportMessage(input: ReportMessageInput, opts: { includePhotoUrl: boolean }): string` — the ONE source of the report text. Reproduce EXACTLY the current format/emojis/labels/ideal ranges from VisitForm `handleSendReportWhatsApp` (`🏊 Relatório da Manutenção - <name>`, `📅 Data`, `⏰ *Saída:*`, `💧 Parâmetros da Água` with pH/Cloro/Alcalinidade/Condição, `🔄 Processos Realizados`, `🧪 Produtos Utilizados`, `📦 Solicitação de Produtos`, `📝 Obs Geral`, `✅ Visita concluída!`, `🏊 _Relatório enviado automaticamente via Piscineiro Mestre_`). The line `\n📸 Foto da Piscina:\n<photoUrl>\n` is emitted ONLY when `opts.includePhotoUrl === true` AND `photoUrl` is present. Same conditional field guards as today (only append a line when its value is truthy). Format `date` with `toLocaleDateString('pt-BR')` when a `Date` is passed; pass through if already a string.
      (c) `compartilharRelatorio({ photoUrl, phone, textoLimpo, textoComLink }: { photoUrl?: string|null; phone: string; textoLimpo: string; textoComLink: string }): Promise<ShareOutcome>` implementing the APPROVED flow, in this order, inside a try/catch:
        1. If `photoUrl`, attempt to download the file: `const blob = await (await fetch(photoUrl)).blob(); const file = new File([blob], 'relatorio-piscina.jpg', { type: blob.type || 'image/jpeg' });`. A failure here (CORS/network) must NOT throw out — fall through to Fallback 1.
        2. Native share with file: if `typeof navigator !== 'undefined' && navigator.share && navigator.canShare?.({ files: [file] })` → `await navigator.share({ title: 'Relatório de Manutenção', text: textoLimpo, files: [file] })`.
        3. Fallback 1 (canShare rejects files, OR the fetch failed, OR there is no `photoUrl` but `navigator.share` exists): `await navigator.share({ title: 'Relatório de Manutenção', text: textoComLink })`.
        4. Fallback 2 (no `navigator.share`, desktop): `const phoneDigits = phone.replace(/\D/g, '').replace(/^55/, '')` so the prefix is NOT duplicated (reports already carry `55`); then `window.open('https://wa.me/55' + phoneDigits + '?text=' + encodeURIComponent(textoComLink), '_blank')`.
        5. Cancellation: if a caught `error.name === 'AbortError'` → return SILENTLY (an outcome the UI treats as "no toast"). Any other error → surface it (return a failed outcome or rethrow) so the UI can show `toast.error`.
        6. iOS Safari PWA: `navigator.share` must run from the click gesture. Keep the image `fetch` minimal/fast; if `NotAllowedError` is thrown by `navigator.share`, degrade to Fallback 1 (text-only share) and, if that also fails, Fallback 2 — never leave a pending promise that keeps the button spinning. Ensure every path resolves/returns.
      Export `ShareOutcome` (and `ReportMessageInput`) for the two callers.
      Files: `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\lib\shareReport.ts` (new)
      Verify: TYPECHECK (no new errors) and BUILD (`Compiled successfully`). Sequenced first — B2 and B3 import from this module.

- [ ] B2. Rewrite `handleSendReportWhatsApp` in VisitForm to use the helper. Add a per-button loading state (e.g. `const [isSharingReport, setIsSharingReport] = useState(false)`) to prevent double clicks; keep the early `toast.error('Cliente não possui telefone cadastrado.')` guard when `!client?.phone`. Build `const data = form.getValues();`, then `const textoLimpo = buildReportMessage({ ...mapped-from-data }, { includePhotoUrl: false })` and `const textoComLink = buildReportMessage({ ...mapped-from-data }, { includePhotoUrl: true })` (map VisitForm shape → `ReportMessageInput`: `clientName: client.name`, `date: new Date()`, `photoUrl: data.photo_url`, etc.). Call `await compartilharRelatorio({ photoUrl: data.photo_url, phone: client.phone, textoLimpo, textoComLink })` inside try/finally; on a real (non-abort) failure call `toast.error(...)`; on `AbortError`/success stay silent. Keep calling `onFinish()` after the share completes. Reset the loading state in `finally`. Disable the step-6 button while `isSharingReport`. Do NOT remove the button or change its `owner`/`solo` visibility condition.
      Files: `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\components\VisitForm.tsx`
      Verify: TYPECHECK (no new errors) and BUILD (`Compiled successfully`). Depends on B1.

- [ ] B3. Rewrite `handleSendWhatsApp` in relatorios page to use the helper. PRESERVE the recipient rule by resolving the phone BEFORE calling the helper: keep the `role === 'worker'` branch that fetches `tenants.phone` (and the "worker vs client" missing-phone toasts exactly as today), producing a resolved `targetPhone`; pass that resolved phone to `compartilharRelatorio` (do NOT move the recipient rule into the helper). Build `textoLimpo = buildReportMessage({ ...mapped-from-report }, { includePhotoUrl: false })` and `textoComLink = buildReportMessage({ ...mapped-from-report }, { includePhotoUrl: true })` mapping the BANK shape → `ReportMessageInput` (`clientName`, `date: report.date`, `cloro: report.chlorine`, `alcalinidade: report.alkalinity`, `waterCondition: report.water_condition`, `productsUsed: report.products_used`, `productsToRequest: report.products_to_request`, `notes: report.description`, `departureTime: report.departure_time`, `photoUrl: report.photo_url`, `ph: report.ph`). Add a per-report loading state (e.g. track the sharing report id so each date button disables itself during share) to prevent double clicks. Call `await compartilharRelatorio({ photoUrl: report.photo_url, phone: targetPhone, textoLimpo, textoComLink })`; keep `toast.error` for real errors only (silent on `AbortError`). The helper normalizes the `55` prefix, so pass `targetPhone` as-is (the helper strips a leading `55` before prepending).
      Files: `c:\dev\piscineiro-mestre\.worktrees\polish-share\apps\pwa\src\app\dashboard\relatorios\page.tsx`
      Verify: TYPECHECK (no new errors) and BUILD (`Compiled successfully`). Depends on B1.

---

## Do NOT (from task restrictions)
- Do NOT touch `apps/owner` or `apps/super-admin` — only `apps/pwa`. Avoid `packages/shared` (not needed; `ReportMessageInput` lives in `shareReport.ts`).
- Do NOT change the DB schema or the `useProductRequests` hook.
- Do NOT change the open-request import logic on the solicitar-produtos page (Bloco A is display/label/catalog/CSS only).
- Do NOT change the salt-generator auto-add logic in VisitForm when removing `sal` from the catalog.
- Keep edits to existing files additive/localized; no refactors beyond the items above.
- Do NOT edit `apps/pwa/.next/**` or anything under `.worktrees/**` other than this worktree's own source.

## Nota de verificação (iteração 1 — implementação completa)

Rodado a partir de `c:\dev\piscineiro-mestre\.worktrees\polish-share`:

- `npx tsc --noEmit -p apps/pwa/tsconfig.json` → **15 erros no total**, todos PRÉ-EXISTENTES em arquivos NÃO tocados (api/upload/route.ts, clientes/[id]/page.tsx, ClienteAvulsoModal.tsx, FillReminder.tsx, PaymentsDueWidget.tsx, FillReminderContext.tsx, useBilling.ts, useClientDetails.ts, usePayments.ts, visit-utils.ts). **ZERO erros** em arquivos criados/modificados (shareReport.ts, DailyRouteWidget.tsx, solicitar-produtos/[clientId]/page.tsx, products.ts, VisitForm.tsx, relatorios/page.tsx). Critério atendido.
- `npm run build --workspace @piscineiro/pwa` → **`Compiled successfully in 39.9s`** e `Generating static pages (26/26)`. As rotas `/dashboard/solicitar-produtos/[clientId]` e `/dashboard/relatorios` foram geradas (confirmado em `.next/server/app/dashboard/`). A etapa seguinte de standalone falhou com `EINVAL: copyfile ... [externals]_node:inspector...` — falha AMBIENTAL do Windows (cópia para `.next/standalone`), NÃO relacionada às features. Aceitável conforme o plano.

## Known-acceptable verification outcomes
- TYPECHECK may still print the 15 pre-existing errors in untouched files; these are NOT regressions. Criterion = no NEW errors in the created/modified files.
- BUILD reaching `Compiled successfully` is the pass; a subsequent standalone/EINVAL failure on Windows is environmental and acceptable.
