# Perfil do Piscineiro — Fase 1

Reescreve o perfil do piscineiro para o contrato enxuto da Fase 1 (foto, nome, telefone, email, cidade), corrige a persistência que não salvava, adiciona upload de avatar client-side para o bucket `diagnostics` e reescreve o widget de sidebar para exibir os cinco campos com um placeholder de estrelas reservado para a Fase 2. O schema zod gigante foi substituído por um schema dedicado de cinco campos mantendo o nome exportado `PiscineiroProfile` para não quebrar imports. A migração de banco é entregue como `migration.sql` idempotente para o usuário rodar manualmente; nenhum comando toca o banco.

Watch for: nada bloqueante. Dois pontos informativos de baixo risco — o schema declara `phone` como obrigatório (`min 10`) mas nunca aplica o mesmo regime de obrigatoriedade a `city`/`name` no fluxo de setup, e o `upsert` do setup grava `account_type` a partir de `user_metadata` (correto, pois só roda quando não há perfil). Ambos abaixo.

**Verdict**: APPROVED

## High-level view

O contrato do form foi reduzido a `{ name, phone, city, email, avatarUrl }` e o schema zod foi reescrito do zero mantendo o símbolo exportado `PiscineiroProfile`, de modo que os dois consumidores e o widget continuam importando o mesmo nome. O form usa o stack shadcn `Form/FormField`, telefone com `IMaskInput` em `unmask` e email `readOnly/disabled` — sem qualquer bloco de JSX morto comentado.

A persistência que antes não salvava foi corrigida na página `dashboard/perfil`: o `upsert` grava id, name, phone, city, email, avatar_url, updated_at e reenvia `account_type` lido do banco, com `toast.success` no sucesso e `toast.error` com a mensagem no erro — o `catch` não engole mais nada. A página também reflete o resultado na UI em vez de redirecionar.

O upload de avatar foi extraído para um helper (`uploadAvatar.ts`): valida que o arquivo é imagem, deriva a extensão do nome com fallback por MIME, faz `upload` com `upsert: true` no bucket `diagnostics` sob `avatars/{userId}.<ext>` e devolve a URL pública com cache-busting `?v=<timestamp>`. Os dois consumidores embrulham o helper e emitem `toast.error` quando falha.

O widget de sidebar passou a exibir foto, nome, telefone (formatado só para exibição), email e cidade, com fallback por iniciais; o legado `company_name`/`sobrenome` sumiu. As estrelas são apenas um placeholder estático marcado `TODO Fase 2` — não há tabela nem lógica de reviews, como pedido. A migração adiciona `phone` e `city` com `IF NOT EXISTS` e mexe só na policy de INSERT, sem tocar SELECT/UPDATE. `apps/owner` e `apps/super-admin` não foram tocados.

<details>
<summary>Issues (2)</summary>

1. **Obrigatoriedade assimétrica de campos** (possible) — `phone` é `min(10)` obrigatório enquanto `city` é opcional; é coerente com a spec do MVP, mas vale confirmar que telefone realmente deve bloquear o submit e cidade não. Nenhuma ação necessária se for intencional.
2. **`account_type` vindo de metadata no setup** (possible) — o `upsert` do `setup-piscineiro` grava `account_type` de `user.user_metadata`, o que é correto porque a página só renderiza o form quando não há perfil (redireciona se já existe). Monitorar caso o guarda de `hasProfile` mude no futuro.

</details>

<details>
<summary>Details</summary>

## Assimetria de obrigatoriedade no schema

O schema (`piscineiroProfileSchema`, tipo `PiscineiroProfile` preservado) declara `phone` obrigatório (`min(10)`) mas `city` opcional (`.optional().or(z.literal(''))`). A assimetria é a única decisão do schema que não é auto-evidente: se a intenção fosse que ambos bloqueiem ou ambos liberem o submit, o reviewer humano deve confirmar. Não é bloqueante.

## Form sem código morto

Nenhum bloco `/* ... */` de JSX comentado, tabs legadas, `sobrenome`, `calculateProgress` ou campos antigos — o requisito de "sem código morto comentado" está cumprido. Telefone usa `IMaskInput` com `unmask` e `onAccept` gravando o valor cru; email é `readOnly`/`disabled`. O `handleAvatarChange` zera `event.target.value` após capturar o arquivo, permitindo reenviar o mesmo arquivo depois de um erro.

## Upload de avatar

O helper `uploadAvatar.ts` lança em caso de falha, e cada consumidor o embrulha emitindo `toast.error` antes de re-lançar, de modo que o form interrompe o submit sem gravar uma URL inválida — o único detalhe não óbvio do fluxo de upload. Bucket `diagnostics`, caminho `avatars/{userId}.<ext>`, `upsert: true`, validação de imagem e cache-busting `?v=${Date.now()}` batem com a spec.

## Widget de sidebar e placeholder de estrelas

O placeholder de estrelas são cinco `Star` estáticos esmaecidos com `aria-hidden` e o texto "Em breve", precedido de `{/* TODO Fase 2: média de avaliações (estrelas) do piscineiro */}`. Não há tabela de reviews nem lógica de cálculo — a Fase 2 fica corretamente fora do escopo. Não resta nenhum `company_name`/`sobrenome`. O `loadProfile` trata `PGRST116` (sem linha) como estado "sem perfil" em vez de erro.

## Migração e contenção de blast radius

`migration.sql` é idempotente: `add column if not exists phone/city` e um par `drop policy if exists` / `create policy ... for insert ... with check (auth.uid() = id)`. Não há `create policy` de SELECT/UPDATE nem `enable row level security` destrutivo — mexe só na policy de INSERT que faltava para a criação de perfil no setup. Nenhuma etapa de código roda SQL contra o banco. `git diff --name-only` confirma que nenhum arquivo em `apps/owner` ou `apps/super-admin` foi tocado.

## Evidência de verificação

`verification.md` registra tsc com 15 erros, todos pré-existentes e em arquivos não tocados (confirmados reproduzindo a mesma contagem na árvore principal), nenhum dos 6 arquivos alterados aparecendo na lista; e `next build` com `✓ Compiled successfully`, com a única falha sendo a cópia de traces standalone no Windows, descrita como ambiental. A evidência está presente e é coerente com o diff lido. Conforme instruído, não reexecutei build nem tsc.

## File map

- `apps/pwa/src/lib/schemas/piscineiroSchema.ts` — schema zod de 5 campos, mantém export `PiscineiroProfile`.
- `apps/pwa/src/lib/uploadAvatar.ts` — helper novo de upload para bucket `diagnostics` com cache-busting.
- `apps/pwa/src/components/PiscineiroSetupForm.tsx` — form shadcn limpo, sem código morto.
- `apps/pwa/src/app/dashboard/perfil/page.tsx` — persistência corrigida com toast, upload, preserva `account_type`.
- `apps/pwa/src/app/setup-piscineiro/page.tsx` — novo contrato + toast de sucesso + upload.
- `apps/pwa/src/components/PiscineiroProfileWidget.tsx` — exibe 5 campos + placeholder de estrelas.
- `apps/pwa/.agents/tasks/perfil-f1/migration.sql` — migração idempotente (manual).

Diff completo: `git diff main` em `c:\dev\piscineiro-mestre\.worktrees\perfil-f1`.

</details>
