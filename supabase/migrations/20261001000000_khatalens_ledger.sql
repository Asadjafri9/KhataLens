create table if not exists public.shopkeepers (
  id uuid primary key default gen_random_uuid(),
  auth_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  avatar_url text,
  shop_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  shopkeeper_id uuid not null references public.shopkeepers(id) on delete cascade,
  name text not null,
  phone text,
  balance numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  shopkeeper_id uuid not null references public.shopkeepers(id) on delete cascade,
  type text not null check (type in ('credit', 'debit', 'payment')),
  amount numeric(12,2) not null check (amount > 0),
  description text,
  date timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.customers add column if not exists shopkeeper_id uuid references public.shopkeepers(id) on delete cascade;
alter table public.transactions add column if not exists shopkeeper_id uuid references public.shopkeepers(id) on delete cascade;
create index if not exists customers_shopkeeper_balance_idx on public.customers(shopkeeper_id, balance desc);
create index if not exists customers_shopkeeper_phone_idx on public.customers(shopkeeper_id, phone) where phone is not null;
create index if not exists transactions_shopkeeper_date_idx on public.transactions(shopkeeper_id, date desc);
create index if not exists transactions_customer_date_idx on public.transactions(customer_id, date desc);

alter table public.shopkeepers enable row level security;
alter table public.customers enable row level security;
alter table public.transactions enable row level security;

drop policy if exists shopkeepers_own on public.shopkeepers;
create policy shopkeepers_own on public.shopkeepers for all to authenticated
  using (auth_id = (select auth.uid())) with check (auth_id = (select auth.uid()));

drop policy if exists customers_own on public.customers;
create policy customers_own on public.customers for all to authenticated
  using (shopkeeper_id in (select id from public.shopkeepers where auth_id = (select auth.uid())))
  with check (shopkeeper_id in (select id from public.shopkeepers where auth_id = (select auth.uid())));

drop policy if exists transactions_own on public.transactions;
create policy transactions_own on public.transactions for all to authenticated
  using (shopkeeper_id in (select id from public.shopkeepers where auth_id = (select auth.uid())))
  with check (shopkeeper_id in (select id from public.shopkeepers where auth_id = (select auth.uid())));

create or replace function public.create_shopkeeper_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.shopkeepers (auth_id, name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (auth_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_shopkeeper on auth.users;
create trigger on_auth_user_created_shopkeeper
  after insert on auth.users
  for each row execute procedure public.create_shopkeeper_for_auth_user();

create or replace function public.import_ledger_entries(p_entries jsonb, p_date timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shopkeeper_id uuid;
  v_customer_id uuid;
  v_entry jsonb;
  v_name text;
  v_phone text;
  v_amount numeric(12,2);
  v_count integer := 0;
begin
  select id into v_shopkeeper_id from public.shopkeepers where auth_id = auth.uid();
  if v_shopkeeper_id is null then raise exception 'Shopkeeper profile not found'; end if;
  if jsonb_typeof(p_entries) <> 'array' then raise exception 'Entries must be an array'; end if;

  for v_entry in select value from jsonb_array_elements(p_entries)
  loop
    v_name := nullif(trim(v_entry ->> 'name'), '');
    v_phone := nullif(trim(v_entry ->> 'phone'), '');
    v_amount := (v_entry ->> 'amount')::numeric;
    if v_name is null or v_amount is null or v_amount <= 0 then raise exception 'Each entry needs a name and positive amount'; end if;

    v_customer_id := null;
    if v_phone is not null then
      select id into v_customer_id from public.customers
      where shopkeeper_id = v_shopkeeper_id and phone = v_phone
      limit 1;
    end if;

    if v_customer_id is null then
      insert into public.customers (shopkeeper_id, name, phone, balance)
      values (v_shopkeeper_id, v_name, v_phone, v_amount)
      returning id into v_customer_id;
    else
      update public.customers set name = v_name, balance = balance + v_amount
      where id = v_customer_id and shopkeeper_id = v_shopkeeper_id;
    end if;

    insert into public.transactions (customer_id, shopkeeper_id, type, amount, description, date)
    values (v_customer_id, v_shopkeeper_id, 'credit', v_amount, 'Imported via OCR', coalesce(p_date, now()));
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

create or replace function public.record_ledger_payment(p_customer_id uuid, p_amount numeric, p_note text default 'Payment received')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shopkeeper_id uuid;
  v_customer public.customers%rowtype;
  v_paid numeric(12,2);
  v_balance numeric(12,2);
begin
  select id into v_shopkeeper_id from public.shopkeepers where auth_id = auth.uid();
  if v_shopkeeper_id is null then raise exception 'Shopkeeper profile not found'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Payment amount must be greater than 0'; end if;
  select * into v_customer from public.customers
    where id = p_customer_id and shopkeeper_id = v_shopkeeper_id for update;
  if not found then raise exception 'Customer not found'; end if;
  v_balance := greatest(v_customer.balance - p_amount, 0);
  v_paid := v_customer.balance - v_balance;
  update public.customers set balance = v_balance where id = p_customer_id;
  if v_paid > 0 then
    insert into public.transactions (customer_id, shopkeeper_id, type, amount, description)
    values (p_customer_id, v_shopkeeper_id, 'payment', v_paid, coalesce(nullif(p_note, ''), 'Payment received'));
  end if;
  return jsonb_build_object('status', 'success', 'customer_id', p_customer_id, 'paid', v_paid,
    'previous_balance', v_customer.balance, 'new_balance', v_balance);
end;
$$;

revoke all on function public.import_ledger_entries(jsonb, timestamptz) from public;
grant execute on function public.import_ledger_entries(jsonb, timestamptz) to authenticated;
revoke all on function public.record_ledger_payment(uuid, numeric, text) from public;
grant execute on function public.record_ledger_payment(uuid, numeric, text) to authenticated;
