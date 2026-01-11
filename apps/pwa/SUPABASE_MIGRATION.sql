-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  name text,
  email text,
  phone text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Clients table
create table if not exists public.clients (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) not null,
  name text not null,
  address text,
  neighborhood text,
  phone text,
  email text,
  pool_volume numeric,
  service_value numeric,
  visit_frequency text,
  visit_day text,
  visit_days jsonb, -- Array of days
  filter_model text,
  filter_sand_kg numeric,
  last_sand_change date,
  next_sand_change date,
  contract_start_date date,
  payment_due_date integer,
  type text,
  coordinates jsonb, -- { lat: number, lng: number }
  maintenance_history jsonb, -- Array of maintenance events
  reajuste_history jsonb, -- Array of contract adjustments
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Client Visits table
create table if not exists public.client_visits (
  id uuid default uuid_generate_v4() primary key,
  client_id uuid references public.clients(id) on delete cascade not null,
  user_id uuid references auth.users(id) not null, -- Denormalized for easier RLS
  date timestamp with time zone not null,
  ph numeric,
  chlorine numeric,
  alkalinity numeric,
  notes text,
  products_used jsonb, -- Array of objects
  image_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Client Products table (Stock)
create table public.client_products (
  id uuid default uuid_generate_v4() primary key,
  client_id uuid references public.clients(id) on delete cascade not null,
  user_id uuid references auth.users(id) not null,
  name text not null,
  quantity numeric default 0,
  unit text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Ad-hoc Clients (Clientes Avulsos)
create table public.ad_hoc_clients (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references auth.users(id) not null,
  name text not null,
  address text,
  phone text,
  service_type text,
  value numeric,
  ph numeric,
  chlorine numeric,
  alkalinity numeric,
  service_description text,
  date timestamp with time zone,
  month text, -- YYYY-MM
  client_id uuid references public.clients(id), -- Optional link to regular client
  details jsonb, -- Extra fields like pecasUtilizadas, status, etc.
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Subscriptions table
create table public.subscriptions (
  user_id uuid references auth.users(id) on delete cascade primary key,
  status text,
  plan_id text,
  current_period_end timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.client_visits enable row level security;
alter table public.client_products enable row level security;
alter table public.ad_hoc_clients enable row level security;
alter table public.subscriptions enable row level security;

-- RLS Policies

-- Profiles: Users can read/update their own profile
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

-- Clients: Users can only access their own clients
create policy "Users can view own clients" on public.clients
  for select using (auth.uid() = user_id);

create policy "Users can insert own clients" on public.clients
  for insert with check (auth.uid() = user_id);

create policy "Users can update own clients" on public.clients
  for update using (auth.uid() = user_id);

create policy "Users can delete own clients" on public.clients
  for delete using (auth.uid() = user_id);

-- Client Visits
create policy "Users can view own client visits" on public.client_visits
  for select using (auth.uid() = user_id);

create policy "Users can insert own client visits" on public.client_visits
  for insert with check (auth.uid() = user_id);

create policy "Users can update own client visits" on public.client_visits
  for update using (auth.uid() = user_id);

create policy "Users can delete own client visits" on public.client_visits
  for delete using (auth.uid() = user_id);

-- Client Products
create policy "Users can view own client products" on public.client_products
  for select using (auth.uid() = user_id);

create policy "Users can insert own client products" on public.client_products
  for insert with check (auth.uid() = user_id);

create policy "Users can update own client products" on public.client_products
  for update using (auth.uid() = user_id);

create policy "Users can delete own client products" on public.client_products
  for delete using (auth.uid() = user_id);

-- Ad-hoc Clients
create policy "Users can view own ad-hoc clients" on public.ad_hoc_clients
  for select using (auth.uid() = user_id);

create policy "Users can insert own ad-hoc clients" on public.ad_hoc_clients
  for insert with check (auth.uid() = user_id);

create policy "Users can update own ad-hoc clients" on public.ad_hoc_clients
  for update using (auth.uid() = user_id);

create policy "Users can delete own ad-hoc clients" on public.ad_hoc_clients
  for delete using (auth.uid() = user_id);

-- Subscriptions
create policy "Users can view own subscription" on public.subscriptions
  for select using (auth.uid() = user_id);

-- Function to handle new user creation (optional, for profiles)
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, new.raw_user_meta_data->>'name');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user creation
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
