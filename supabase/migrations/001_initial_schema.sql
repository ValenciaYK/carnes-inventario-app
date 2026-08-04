create extension if not exists pgcrypto;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(), name text not null,
  currency_code text not null default 'COP', timezone text not null default 'America/Bogota',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade, full_name text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.business_members (
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'operator' check (role in ('admin','operator')),
  is_active boolean not null default true, primary key (business_id, user_id)
);
create type public.list_item_type as enum ('sale_category','purchase_category','expense_type','payment_method');
create table if not exists public.list_items (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  item_type public.list_item_type not null, name text not null, normalized_name text not null,
  is_system boolean not null default false, is_active boolean not null default true, sort_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (business_id, item_type, normalized_name)
);
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  sale_date date not null, pork_amount numeric(14,0) not null default 0 check (pork_amount >= 0), beef_amount numeric(14,0) not null default 0 check (beef_amount >= 0),
  sausages_amount numeric(14,0) not null default 0 check (sausages_amount >= 0), smoked_amount numeric(14,0) not null default 0 check (smoked_amount >= 0), chicken_amount numeric(14,0) not null default 0 check (chicken_amount >= 0), other_amount numeric(14,0) not null default 0 check (other_amount >= 0),
  total_amount numeric(14,0) generated always as (pork_amount + beef_amount + sausages_amount + smoked_amount + chicken_amount + other_amount) stored,
  observation text, created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade, purchase_date date not null,
  category_id uuid not null references public.list_items(id), supplier_or_invoice text, detail text, amount numeric(14,0) not null check (amount > 0), payment_method_id uuid not null references public.list_items(id),
  created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.inventory_periods (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade, start_date date not null, end_date date not null, period_label text not null,
  pork_initial numeric(14,0) not null default 0 check (pork_initial >= 0), beef_initial numeric(14,0) not null default 0 check (beef_initial >= 0), sausages_initial numeric(14,0) not null default 0 check (sausages_initial >= 0), smoked_initial numeric(14,0) not null default 0 check (smoked_initial >= 0), chicken_initial numeric(14,0) not null default 0 check (chicken_initial >= 0), other_initial numeric(14,0) not null default 0 check (other_initial >= 0),
  initial_total numeric(14,0) generated always as (pork_initial + beef_initial + sausages_initial + smoked_initial + chicken_initial + other_initial) stored,
  pork_final numeric(14,0) check (pork_final is null or pork_final >= 0), beef_final numeric(14,0) check (beef_final is null or beef_final >= 0), sausages_final numeric(14,0) check (sausages_final is null or sausages_final >= 0), smoked_final numeric(14,0) check (smoked_final is null or smoked_final >= 0), chicken_final numeric(14,0) check (chicken_final is null or chicken_final >= 0), other_final numeric(14,0) check (other_final is null or other_final >= 0),
  final_total numeric(14,0) generated always as (case when pork_final is null then null else pork_final + beef_final + sausages_final + smoked_final + chicken_final + other_final end) stored,
  observation text, created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check (end_date >= start_date),
  check ((pork_final is null and beef_final is null and sausages_final is null and smoked_final is null and chicken_final is null and other_final is null) or (pork_final is not null and beef_final is not null and sausages_final is not null and smoked_final is not null and chicken_final is not null and other_final is not null))
);
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade, expense_date date not null, expense_type_id uuid not null references public.list_items(id), observation text, amount numeric(14,0) not null check (amount > 0), created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.user_preferences (user_id uuid references auth.users(id) on delete cascade, business_id uuid references public.businesses(id) on delete cascade, dashboard_start_date date, dashboard_end_date date, updated_at timestamptz not null default now(), primary key (user_id,business_id));
create table if not exists public.audit_logs (id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade, user_id uuid references auth.users(id), action text not null, entity_type text not null, entity_id uuid, metadata jsonb not null default '{}', created_at timestamptz not null default now());

create index if not exists sales_business_date_idx on public.sales(business_id, sale_date desc);
create index if not exists purchases_business_date_idx on public.purchases(business_id, purchase_date desc);
create index if not exists inventory_business_dates_idx on public.inventory_periods(business_id, start_date desc, end_date desc);
create index if not exists expenses_business_date_idx on public.expenses(business_id, expense_date desc);

create or replace function public.is_business_member(target_business uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from business_members where business_id=target_business and user_id=auth.uid() and is_active); $$;
create or replace function public.is_business_admin(target_business uuid) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from business_members where business_id=target_business and user_id=auth.uid() and is_active and role='admin'); $$;

do $$ declare t text; begin foreach t in array array['businesses','business_members','list_items','sales','purchases','inventory_periods','expenses','user_preferences','audit_logs'] loop execute format('alter table public.%I enable row level security', t); end loop; end $$;
create policy business_member_read on public.businesses for select using (is_business_member(id));
create policy business_member_manage on public.businesses for update using (is_business_admin(id));
create policy membership_read on public.business_members for select using (is_business_member(business_id));
create policy list_items_member on public.list_items for select using (is_business_member(business_id));
create policy list_items_admin on public.list_items for all using (is_business_admin(business_id)) with check (is_business_admin(business_id));
create policy sales_member on public.sales for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy purchases_member on public.purchases for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy inventory_member on public.inventory_periods for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy expenses_member on public.expenses for all using (is_business_member(business_id)) with check (is_business_member(business_id));
create policy preferences_owner on public.user_preferences for all using (user_id=auth.uid() and is_business_member(business_id)) with check (user_id=auth.uid() and is_business_member(business_id));
create policy audit_member on public.audit_logs for select using (is_business_member(business_id));
