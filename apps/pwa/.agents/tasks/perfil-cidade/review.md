# Perfil: sidebar refresh + cidade/estado padronizados

Splits the single "Cidade de atuação" free-text field into a standardized ESTADO (UF) picker plus a CIDADE autocombo backed by the IBGE municipality API, and makes the sidebar profile widget refetch so edits made in `/dashboard/perfil` show up on return to the dashboard without a manual reload. Persistence of the new `state` column is wired through both form consumers, the zod schema, and the widget's display (`city - UF`). The column itself does not yet exist in the database; an idempotent `migration.sql` is provided for the user to run manually.

Watch for: saving `state` before the migration runs fails the entire upsert, not just the state field (confirmed — accepted trade-off per the plan and the user, surfaced as a clear error toast). The widget's three refetch triggers can fire redundantly on one navigation (confirmed — idempotent, harmless).

**Verdict**: APPROVED

## High-level view

The sidebar widget lives in `Sidebar.tsx`, which is mounted once by the persistent `AppLayout` and never remounts across `/dashboard/*` client-side navigation. The fix extracts the fetch into a `useCallback` and drives it from three triggers: mount/user-change, window focus + document visibility, and a `usePathname` effect that refetches on entering any `/dashboard` route. The pathname trigger is the one that actually covers the SPA perfil→dashboard case, since window focus never changes there.

The city field is now a dependent pair: a Radix `Select` for UF (static 27-item list, no network) and a self-rolled combobox that fetches municipalities for the chosen UF from IBGE. The combobox degrades correctly: it is disabled until a state is picked, shows loading and error states, and always accepts free-typed text so an IBGE outage never blocks saving. Changing the UF clears the previously selected city.

Persistence adds `state` to the zod schema, to the upsert payload in both `dashboard/perfil/page.tsx` and `setup-piscineiro/page.tsx`, and to the load mapping and post-save local state on the perfil page. The setup page is a first-run flow that never loads existing profile data into the form, so it correctly only touches the upsert. Because `state` is sent in the same upsert object as the other fields, an absent `state` column fails the whole save (PostgREST PGRST204) rather than silently dropping one field; the existing catch surfaces `error.message` in a toast. This is the trade-off the plan documents and the user accepted by agreeing to run the migration first.

<details>
<summary>Issues (2)</summary>

1. **State save depends on migration** — until the user runs `migration.sql`, saving with a selected state fails the entire upsert (all fields) with a toast; this is the accepted documented trade-off, no code change required. Confirm the migration was run before relying on state persistence.
2. **Redundant refetches on navigation** — the widget's pathname + focus/visibility effects can each call `loadProfile` on a single navigation; idempotent and harmless, no action needed unless request volume becomes a concern.

</details>

<details>
<summary>Details</summary>

### Sidebar refetch wiring

The widget is rendered by `Sidebar.tsx` inside the persistent `AppLayout`, so navigating from `/dashboard/perfil` back to `/dashboard` does not remount it and the old `useEffect([user])` ran only once. The change extracts the fetch into `loadProfile` (a `useCallback` keyed on `user`) and wires three effects: one for mount/user-change, one registering `window` `focus` and `document` `visibilitychange` listeners (removed in cleanup), and one keyed on `pathname` that refetches when the path starts with `/dashboard`. The pathname effect is what closes the reported bug, since an SPA navigation never fires a window focus event.

The three triggers can each invoke `loadProfile` on a single navigation (pathname changes and, in some flows, focus fires too). Each call is idempotent; the cost is an extra Supabase read, with no polling and no race that leaves stale data.

`loadProfile` no longer sets `isLoading(true)` on every call — only the mount effect does. Focus/visibility/pathname refetches update the data in place without flashing the loading skeleton.

### State + City dependent fields

Selecting or changing the UF clears `city` via `form.setValue('city', '')`, so a stale city from a previous state cannot persist.

`CityCombobox` fetches `https://servicodados.ibge.gov.br/api/v1/localidades/estados/{UF}/municipios` on UF change, aborting the in-flight request on cleanup. On failure it sets `hasError`, clears the list, and shows a message telling the user they can type the city manually. The input accepts arbitrary text throughout, so an IBGE outage degrades to free typing rather than blocking the save — the stated fallback requirement. AbortError is explicitly ignored so a cancelled fetch does not flip the field into the error state. The dropdown caps rendering at 50 items.

### Persistence across both consumers

Both `dashboard/perfil/page.tsx` and `setup-piscineiro/page.tsx` add `state: profile.state || null` to the upsert payload; the perfil page also maps `state` on load and in the post-save `setCurrentProfile`. The setup page is a create-only flow — it selects only `id` to decide whether to redirect and never feeds `initialData` into the form — so it has no load-mapping to add.

The upsert sends `state` in the same object as the other columns. If the `state` column is missing, PostgREST returns PGRST204 and rejects the whole request, so name/phone/city do not persist either on that attempt. The plan calls this out as deliberate ("falha com mensagem, não quebra silenciosa") and the user accepted it by agreeing to run the migration. Both catch blocks extract the error message into a `toast.error`, so the failure is visible rather than silent — matching the user's earlier PGRST204 reports as the signal that a column was missing.

### Widget display

`formatLocation(city, state)` renders `"{city} - {state}"` when both exist and falls back to `city` alone otherwise, at both the collapsed summary line and the expanded `MapPin` block. Both render sites remain gated on `profile.city`, so a profile with only a state set (no city) shows nothing in those spots — acceptable, since the form never produces a state without a city.

### Scope and verification evidence

The diff touches only `apps/pwa`; `git diff main` shows no changes under `apps/owner` or `apps/super-admin`, the work is a single commit on `deploy/perfil-cidade`, and nothing is pushed. `migration.sql` contains exactly `alter table public.profiles add column if not exists state text;` and is not executed by the change. The recorded `verification.md` reports `tsc --noEmit` with 15 pre-existing errors all in untouched files and the six changed files compiling clean, plus a `next build` (26/26 pages) that fails only at the Windows standalone copy step (the documented environmental EINVAL). The evidence is specific and consistent with the diff; no spot-check was warranted.

</details>

<details>
<summary>File map</summary>

- `apps/pwa/src/lib/schemas/piscineiroSchema.ts` — adds optional `state` field to the zod schema.
- `apps/pwa/src/lib/brazilStates.ts` — new static 27-UF list + `isValidUf` helper.
- `apps/pwa/src/components/PiscineiroSetupForm.tsx` — UF `Select` + new `CityCombobox` (IBGE fetch, free-type fallback) replacing the single city input.
- `apps/pwa/src/components/PiscineiroProfileWidget.tsx` — refetch on focus/visibility/pathname; `city - UF` display.
- `apps/pwa/src/app/dashboard/perfil/page.tsx` — `state` in load mapping, upsert, and post-save local state.
- `apps/pwa/src/app/setup-piscineiro/page.tsx` — `state` in the create upsert payload.
- `apps/pwa/.agents/tasks/perfil-cidade/migration.sql` — idempotent `add column if not exists state`.
- `apps/pwa/.agents/tasks/perfil-cidade/verification.md` — recorded tsc/build evidence.

Full diff: `git diff main` in `c:\dev\piscineiro-mestre\.worktrees\perfil-cidade`.

</details>
