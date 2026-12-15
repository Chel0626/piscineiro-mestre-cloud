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
