-- Garante que a tabela piscineiro_profiles existe
create table if not exists public.piscineiro_profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  nome text,
  sobrenome text,
  email text,
  telefone text,
  cidade text,
  estado text,
  cep text,
  endereco text,
  empresa text,
  experiencia text,
  especialidades jsonb,
  certificacoes jsonb,
  biografia text,
  site text,
  instagram text,
  whatsapp text,
  disponivel boolean,
  aceita_emergencia boolean,
  raio_atendimento numeric,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilita RLS
alter table public.piscineiro_profiles enable row level security;

-- Remove política antiga se existir para evitar duplicidade/conflito
drop policy if exists "Users can manage their own piscineiro profile" on public.piscineiro_profiles;

-- Cria a política de acesso
create policy "Users can manage their own piscineiro profile"
  on public.piscineiro_profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Garante permissões para o role authenticated (caso necessário)
grant all on public.piscineiro_profiles to authenticated;
