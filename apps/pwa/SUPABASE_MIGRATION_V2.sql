-- Add products_requested to client_visits
alter table public.client_visits add column products_requested jsonb;

-- Allow users to update their own subscription (for free plan activation)
create policy "Users can insert own subscription" on public.subscriptions
  for insert with check (auth.uid() = user_id);

create policy "Users can update own subscription" on public.subscriptions
  for update using (auth.uid() = user_id);

-- Add columns to subscriptions for MercadoPago
alter table public.subscriptions add column mercadopago_subscription_id text;
alter table public.subscriptions add column payer_email text;
alter table public.subscriptions add column last_event text;

-- Storage Bucket for Diagnostics
insert into storage.buckets (id, name, public)
values ('diagnostics', 'diagnostics', true)
on conflict (id) do nothing;

create policy "Public Access"
  on storage.objects for select
  using ( bucket_id = 'diagnostics' );

create policy "Authenticated Upload"
  on storage.objects for insert
  to authenticated
  with check ( bucket_id = 'diagnostics' );
