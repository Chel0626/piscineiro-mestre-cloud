# Implementation Plan — Perfil do Piscineiro (Fase 1)

Worktree: `c:\dev\piscineiro-mestre\.worktrees\perfil-f1`. Ambiente Windows + PowerShell (separador `;`, nunca `&&`). npm a partir da raiz do worktree. Design congelado: este é um loop de implementação+revisão de código, não há fase de design.

## Comandos reais do projeto (descobertos na exploração)

- Monorepo npm workspaces; app alvo: `apps/pwa` (package `@piscineiro/pwa`). Alias `@/*` → `apps/pwa/src/*`.
- Build (Next.js 15 + turbopack): a partir de `c:\dev\piscineiro-mestre\.worktrees\perfil-f1\apps\pwa` → `npm run build`.
- Type-check (tsc não emite; `noEmit: true`): a partir de `apps/pwa` → `npx tsc --noEmit -p tsconfig.json`.
- Lint: a partir de `apps/pwa` → `npm run lint`.
- Não há framework de testes unitários no PWA (sem `test` script e sem vitest/jest nas deps). Verificação = build + tsc + lint + checagens de leitura dirigidas. Toda verificação de comportamento de runtime (salvar, upload) é por leitura do código, pois não existe suíte automatizada.

> Observação: não existe `AGENTS.md`/`CONTRIBUTING.md`/`.kiro/steering/*` na raiz do worktree (só READMEs e AGENTS.md dentro de `node_modules`, irrelevantes). O README do PWA cita Firebase, mas o código de perfil usa Supabase (`@piscineiro/shared` exporta o client `supabase`); seguir o código, não o README.

## Decisões de implementação (registradas, não reabrir)

- **Contrato novo do form**: o `PiscineiroSetupForm` passa a operar sobre `{ name, phone, city, email, avatarUrl }` (identificadores em inglês conforme spec; email read-only vindo de `user.email`). NOME vira campo único (`profiles.name`); removemos `sobrenome`. Motivo: a spec define FOTO/NOME/TELEFONE/EMAIL/CIDADE como os únicos campos da Fase 1.
- **Schema zod**: criar um schema enxuto novo (`piscineiroProfileFormSchema`) com só os 5 campos, em vez de mutilar o `piscineiroProfileSchema` gigante. Motivo: o schema atual tem ~20 campos opcionais (localização, profissional, sobre, config) que não são usados por nenhum consumidor da Fase 1; um schema dedicado evita campos órfãos e deixa o contrato explícito. O tipo exportado `PiscineiroProfile` é reescrito para esse formato, já que os dois consumidores e o widget importam esse nome.
- **Upload de avatar**: client-side via `supabase.storage.from('diagnostics').upload('avatars/{user.id}.<ext>', file, { upsert: true })`; extensão derivada de `file.name` com fallback por `file.type`; abortar com toast se `!file.type.startsWith('image/')`. URL pública via `getPublicUrl` + cache-busting `?v=<Date.now()>`, persistida em `profiles.avatar_url`. Motivo: bucket `diagnostics` já existe com policy de upload autenticado e leitura pública (fato confirmado); não há uso prévio de Storage no PWA para copiar, então seguimos a API padrão do supabase-js v2.
- **Banco**: não alterar via código. Gerar `migration.sql` idempotente para o usuário rodar. O código assume que `phone` e `city` já existirão.

---

# Implementation Plan

- [ ] 1. Gerar o arquivo de migração SQL idempotente (DBA roda manualmente; o código assume as colunas existentes).
      Conteúdo exato do arquivo (ver bloco abaixo): adiciona `phone` e `city` em `public.profiles` e cria SÓ a policy de INSERT para o próprio usuário, sem tocar em SELECT/UPDATE.
      Files: `apps/pwa/.agents/tasks/perfil-f1/migration.sql`
      Verify: abrir o arquivo e confirmar que contém os dois `ADD COLUMN IF NOT EXISTS` e o par `drop policy if exists` / `create policy ... with check (auth.uid() = id)`, e que NÃO há `create policy` de SELECT/UPDATE nem `alter table ... enable row level security` destrutivo. Nenhum comando roda contra o banco nesta etapa.

- [ ] 2. Reescrever o schema zod para o contrato da Fase 1, mantendo o nome do tipo exportado `PiscineiroProfile` para não quebrar imports.
      Substituir `piscineiroProfileSchema` por um schema enxuto com: `name` (string, min 2), `phone` (string, min 10), `city` (string, opcional/`.min(2)`), `email` (string email), `avatarUrl` (string url opcional ou `''`). Manter export do nome `piscineiroProfileSchema` (reaproveitado pelo form) e redefinir `export type PiscineiroProfile = z.infer<...>`. Remover os blocos de localização/profissional/sobre/configuração e timestamps do schema de form (podem permanecer `especialidadesOptions`/`estadosBrasil` se referenciados em outro lugar — grep antes de remover; se não referenciados, remover).
      Files: `apps/pwa/src/lib/schemas/piscineiroSchema.ts`
      Verify: `npx tsc --noEmit -p tsconfig.json` (em `apps/pwa`). Espera-se que o tsc aponte os pontos que ainda usam `nome/sobrenome/empresa/criadoEm/...` — esses são corrigidos nos itens 3–6; ao fim do item 6 o tsc deve passar limpo. Nesta etapa isolada, confirmar por leitura que o schema exporta `name/phone/city/email/avatarUrl` e o tipo `PiscineiroProfile`.

- [ ] 3. Reescrever `PiscineiroSetupForm` para o form limpo da Fase 1, removendo todo o código morto comentado.
      Usar o stack shadcn `Form/FormField/FormItem/FormLabel/FormControl/FormMessage` (de `@/components/ui/form`) com o `useForm`/`zodResolver` já existentes. Campos: FOTO (input file + preview via `Avatar`/`AvatarImage`, com handler de upload recebido por prop — ver item 5), NOME (`name`, Input único), TELEFONE (`phone`, `IMaskInput mask="(00) 00000-0000"` `unmask` no mesmo padrão do `ClientForm.tsx`), EMAIL (Input `type="email"` `readOnly`/`disabled`, valor de `user.email`), CIDADE (`city`, Input texto). `defaultValues`/`reset` passam a usar `{ name, phone, city, email, avatarUrl }`. Remover `sobrenome`, `disponivel`, `aceitaEmergencia`, o `calculateProgress` baseado em campos antigos (ajustar para os campos novos OU remover o Progress), e todo o bloco JSX comentado de tabs. O `onSubmit` continua chamando `onComplete(data)` — a persistência real fica nas páginas (itens 4). Toast de sucesso/erro da persistência fica nas páginas; o form não deve emitir toast de "Perfil criado" falso.
      Files: `apps/pwa/src/components/PiscineiroSetupForm.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` e `npm run lint` (em `apps/pwa`). Por leitura: confirmar ausência de qualquer `/* ... */` de JSX morto e de referências a campos removidos; confirmar que `email` está `readOnly`/`disabled` e que o telefone usa `IMaskInput` com `unmask`.

- [ ] 4. Corrigir a persistência em `dashboard/perfil/page.tsx` — SALVAR de verdade com toast de sucesso/erro.
      No `loadProfile`, mapear o registro do banco para o novo contrato: `{ name, phone, city, email, avatarUrl }` (remover `sobrenome`/`empresa`/`criadoEm`/`atualizadoEm` e o split de `name`). No `handleProfileUpdate`, montar `dbProfile = { id: user.id, name: profile.name, phone: profile.phone, city: profile.city, email: user.email, avatar_url: profile.avatarUrl ?? null, updated_at: new Date().toISOString() }` e fazer `upsert`. Preservar `account_type`: como o upsert sobrescreve a linha, ler o `account_type` atual no `loadProfile` e reenviá-lo no upsert (ou usar upsert com `onConflict: 'id'` sem apagar — confirmar na leitura que não estamos zerando `account_type`; incluir `account_type` no `dbProfile` a partir do valor carregado). Em erro, `toast.error(...)` com a mensagem; em sucesso, `toast.success('Perfil atualizado!')` e refletir na UI (atualizar `currentProfile`) antes/instead de redirecionar — manter o `router.push('/dashboard')` após o toast de sucesso, ou remover o push para permanecer na página; escolher permanecer e atualizar a UI (requisito "refletir na UI após salvar"). Importar `toast` de `sonner`.
      Files: `apps/pwa/src/app/dashboard/perfil/page.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` (em `apps/pwa`). Por leitura: confirmar que `phone` e `city` entram no objeto do upsert, que o `catch` chama `toast.error` (não engole), que há `toast.success`, e que `account_type` é preservado no upsert.

- [ ] 5. Implementar o upload de avatar client-side e ligá-lo ao form/perfil.
      Criar um handler (na página `dashboard/perfil` e reutilizável pelo setup, ou um helper em `apps/pwa/src/lib/`): recebe o `File`, valida `file.type.startsWith('image/')` (senão `toast.error` e aborta), deriva `ext` de `file.name` (fallback por `file.type`, ex.: `image/png`→`png`), faz `supabase.storage.from('diagnostics').upload(` + "`avatars/${user.id}.${ext}`" + `, file, { upsert: true, contentType: file.type })`, obtém `supabase.storage.from('diagnostics').getPublicUrl(path).data.publicUrl`, e retorna `${publicUrl}?v=${Date.now()}`. O `PiscineiroSetupForm` chama esse handler no `onChange` do input file, seta `avatarUrl` no form (`setValue('avatarUrl', url)`) e mostra preview. A persistência de `avatar_url` ocorre no upsert do item 4.
      Files: `apps/pwa/src/app/dashboard/perfil/page.tsx`, `apps/pwa/src/components/PiscineiroSetupForm.tsx`, (opcional) `apps/pwa/src/lib/uploadAvatar.ts`
      Verify: `npx tsc --noEmit -p tsconfig.json` e `npm run build` (em `apps/pwa`). Por leitura: confirmar bucket `'diagnostics'`, caminho `avatars/{user.id}.<ext>`, `{ upsert: true }`, validação de imagem com toast, e cache-busting `?v=<timestamp>` na URL persistida.

- [ ] 6. Adaptar `setup-piscineiro/page.tsx` ao novo contrato sem quebrar o setup inicial.
      No `handleProfileComplete`, trocar o mapeamento legado por `{ id: user.id, name: profile.name, phone: profile.phone, city: profile.city, email: user.email, avatar_url: profile.avatarUrl ?? null, account_type: user.user_metadata?.account_type || 'owner', updated_at: new Date().toISOString() }`. Manter o `account_type` (aqui vem do metadata, pois é a criação). Manter o `toast.error` já existente; adicionar `toast.success` no sucesso. Remover referências a `profile.empresa`/`nome`/`sobrenome`. Remover os `console.log` de depuração se desejado (não obrigatório).
      Files: `apps/pwa/src/app/setup-piscineiro/page.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` (em `apps/pwa`). Por leitura: confirmar que o upsert inclui `name/phone/city/avatar_url/account_type` e que não há mais `profile.empresa`/`nome`/`sobrenome`.

- [ ] 7. Reescrever `PiscineiroProfileWidget` para exibir foto, nome, telefone, email, cidade, com placeholder de estrelas (Fase 2) e sem mapeamento legado.
      No `loadProfile`, mapear o registro para `{ name, phone, city, email, avatarUrl }` (remover o split `nome/sobrenome`, `empresa/company_name`). No header do widget, mostrar `Avatar` com `avatarUrl` e fallback por iniciais de `name`; no conteúdo expandido, mostrar nome, telefone (formatado para exibição), email e cidade (usar ícones `MapPin`/etc. já importados do lucide; remover imports não usados como `Briefcase`/`Star`/`ExternalLink` se não forem usados, ou manter `Star` só para o placeholder). Adicionar um placeholder/TODO discreto onde a média de estrelas aparecerá na Fase 2 (ex.: linha com ícones `Star` esmaecidos + comentário `{/* TODO Fase 2: média de avaliações */}`). Não criar tabela nem lógica de reviews. Remover `getExperienceColor/Label` (não usados no novo layout). Manter `Collapsible` e o botão "Editar Perfil".
      Files: `apps/pwa/src/components/PiscineiroProfileWidget.tsx`
      Verify: `npx tsc --noEmit -p tsconfig.json` e `npm run lint` (em `apps/pwa`). Por leitura: confirmar que exibe os 5 campos, que não há `company_name`/`sobrenome`, e que existe o placeholder de estrelas com TODO sem persistência de reviews.

- [ ] 8. Verificação integrada final (build + tsc + lint limpos no PWA).
      Rodar a bateria completa a partir de `apps/pwa`.
      Files: — (nenhuma edição; só se o build/tsc/lint apontarem regressões, voltar ao item correspondente)
      Verify: em `c:\dev\piscineiro-mestre\.worktrees\perfil-f1\apps\pwa` executar, em sequência (PowerShell, separar com `;`): `npx tsc --noEmit -p tsconfig.json` ; `npm run lint` ; `npm run build`. Esperado: tsc sem erros, lint sem erros, `next build` concluindo com sucesso. Os dois consumidores (`/dashboard/perfil` e `/setup-piscineiro`) compilam e o widget renderiza sem referências a campos removidos.

---

## Conteúdo pretendido de `migration.sql`

Arquivo: `apps/pwa/.agents/tasks/perfil-f1/migration.sql`

```sql
-- Perfil do Piscineiro — Fase 1
-- Idempotente. Rodar manualmente no Supabase (SQL Editor). NÃO altera SELECT/UPDATE existentes.

alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists city text;

-- Policy de INSERT para o próprio usuário (apenas INSERT; SELECT/UPDATE não são tocados).
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);
```

## Lacunas e premissas

- RLS: assume-se que `public.profiles` já tem RLS habilitado e policies de SELECT/UPDATE para o próprio usuário (o upsert de UPDATE já "quase" funcionava hoje). A migração só adiciona a policy de INSERT que faltava para a criação de perfil (`setup-piscineiro`). Premissa registrada; não habilitar/forçar RLS via script.
- `account_type`: como `upsert` substitui a linha inteira, o item 4 reenvia `account_type` lido do banco para não zerá-lo; se o DBA preferir `UPDATE` parcial, é uma alternativa futura — para a Fase 1 mantemos upsert com o campo reincluído.
- Exibição do telefone no widget: o valor é persistido sem máscara (unmask). A formatação para exibição é cosmética; se não houver util pronto, exibir o valor cru é aceitável no MVP.
- A migração NÃO é executada por nenhuma etapa de código; é entregue para o usuário rodar (requisito "não alterar o banco direto").
```
