-- Add new columns to profiles table
alter table public.profiles add column if not exists account_type text;
alter table public.profiles add column if not exists company_name text;

-- Function to handle new user creation
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, account_type, company_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'account_type',
    new.raw_user_meta_data->>'company_name'
  );
  return new;
end;
$$;

-- Trigger to call the function on new user creation
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
