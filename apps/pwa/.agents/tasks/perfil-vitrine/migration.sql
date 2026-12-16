-- Migração perfil-vitrine: adiciona specialties e cities (jsonb arrays).
-- Idempotente. Mantém a coluna legada "city". Rodar no SQL editor do Supabase.

alter table public.profiles
  add column if not exists specialties jsonb not null default '[]'::jsonb;

alter table public.profiles
  add column if not exists cities jsonb not null default '[]'::jsonb;

-- Backfill: migra city (texto único) -> cities (array), só onde cities está vazio e city existe.
update public.profiles
  set cities = jsonb_build_array(city)
  where (cities is null or cities = '[]'::jsonb)
    and city is not null
    and btrim(city) <> '';

-- NÃO dropar a coluna "city": ela permanece como legado (web estática/consumidores antigos).

-- Recarrega o schema cache do PostgREST (resolve PGRST204 em novas colunas).
notify pgrst, 'reload schema';
