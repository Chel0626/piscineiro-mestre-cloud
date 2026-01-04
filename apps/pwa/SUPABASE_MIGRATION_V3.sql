create table if not exists public.daily_route_orders (
  user_id uuid references auth.users(id) on delete cascade not null,
  date date not null,
  client_order jsonb,
  temporary_clients jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (user_id, date)
);

alter table public.daily_route_orders enable row level security;

create policy "Users can manage their own route orders"
  on public.daily_route_orders
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create table if not exists public.product_requests (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) not null,
  client_id uuid references public.clients(id),
  client_name text,
  client_address text,
  items jsonb,
  status text default 'pending',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.product_requests enable row level security;

create policy "Users can manage their own product requests"
  on public.product_requests
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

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

alter table public.piscineiro_profiles enable row level security;

create policy "Users can manage their own piscineiro profile"
  on public.piscineiro_profiles
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);
