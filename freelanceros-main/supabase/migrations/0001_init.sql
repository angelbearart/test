-- FreelancerOS schema
create extension if not exists "pgcrypto";

-- Profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  name text,
  sender_email text,
  sender_domain text,
  payment_link text,
  reminders_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Credits
create table if not exists public.credits (
  user_id uuid primary key references auth.users on delete cascade,
  balance int not null default 0,
  updated_at timestamptz not null default now()
);

-- Clients
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  client_name text not null,
  client_email text not null,
  work text not null,
  amount numeric not null,
  currency text not null default 'INR',
  due_date date not null,
  created_at timestamptz not null default now(),
  status text not null default 'pending',
  paid boolean not null default false,
  paused boolean not null default false,
  reminder_stage text not null default 'polite',
  firm_approved boolean not null default false,
  final_approved boolean not null default false,
  last_reminder_at timestamptz,
  credit_consumed boolean not null default false
);

create index if not exists clients_user_id_idx on public.clients (user_id);
create index if not exists clients_due_date_idx on public.clients (due_date);

-- Email logs (notifications source)
create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  sent_at timestamptz not null default now(),
  attempt_number int not null,
  tone text not null
);

create index if not exists email_logs_user_id_idx on public.email_logs (user_id);
create index if not exists email_logs_client_id_idx on public.email_logs (client_id);
create index if not exists email_logs_sent_at_idx on public.email_logs (sent_at);

-- Processed payments (idempotency)
create table if not exists public.processed_payments (
  id uuid primary key default gen_random_uuid(),
  payment_id text not null unique,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

-- Rate limits
create table if not exists public.rate_limits (
  id bigserial primary key,
  key text not null,
  created_at timestamptz not null default now()
);

-- Create profile + credits for new users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, name, sender_email)
  values (new.id, new.raw_user_meta_data->>'name', new.email)
  on conflict (user_id) do nothing;

  insert into public.credits (user_id, balance)
  values (new.id, 0)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Credits: add credits (server-side only)
create or replace function public.dev_add_credits(uid uuid, qty int)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.credits (user_id, balance)
  values (uid, qty)
  on conflict (user_id) do update
    set balance = public.credits.balance + excluded.balance,
        updated_at = now();
end;
$$;

-- Consume one credit on first reminder (idempotent)
create or replace function public.consume_credit_for_client(p_client_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_consumed boolean;
  v_balance int;
begin
  select user_id, credit_consumed
    into v_user_id, v_consumed
  from public.clients
  where id = p_client_id
  for update;

  if v_user_id is null then
    return false;
  end if;

  if v_consumed then
    return true;
  end if;

  select balance
    into v_balance
  from public.credits
  where user_id = v_user_id
  for update;

  if v_balance is null or v_balance < 1 then
    return false;
  end if;

  update public.credits
    set balance = balance - 1,
        updated_at = now()
  where user_id = v_user_id;

  update public.clients
    set credit_consumed = true
  where id = p_client_id;

  return true;
end;
$$;

-- Create client without deducting credits (credits consumed on first reminder)
create or replace function public.create_client_and_deduct_credit(
  p_user_id uuid,
  p_client_name text,
  p_client_email text,
  p_work text,
  p_amount numeric,
  p_currency text,
  p_due_date date
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_client_id uuid;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    raise exception 'unauthorized';
  end if;

  insert into public.clients (
    user_id,
    client_name,
    client_email,
    work,
    amount,
    currency,
    due_date,
    status,
    paid,
    paused,
    reminder_stage
  )
  values (
    p_user_id,
    p_client_name,
    p_client_email,
    p_work,
    p_amount,
    p_currency,
    p_due_date,
    'pending',
    false,
    false,
    'polite'
  )
  returning id into v_client_id;

  insert into public.credits (user_id, balance)
  values (p_user_id, 0)
  on conflict (user_id) do nothing;

  return v_client_id;
end;
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.credits enable row level security;
alter table public.clients enable row level security;
alter table public.email_logs enable row level security;
alter table public.processed_payments enable row level security;

create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = user_id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = user_id);

create policy "credits_select_own" on public.credits
  for select using (auth.uid() = user_id);

create policy "clients_select_own" on public.clients
  for select using (auth.uid() = user_id);
create policy "clients_insert_own" on public.clients
  for insert with check (auth.uid() = user_id);
create policy "clients_update_own" on public.clients
  for update using (auth.uid() = user_id);
create policy "clients_delete_own" on public.clients
  for delete using (auth.uid() = user_id);

create policy "email_logs_select_own" on public.email_logs
  for select using (auth.uid() = user_id);
