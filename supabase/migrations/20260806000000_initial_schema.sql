-- BuildFlow-Pro initial schema: multi-tenant SaaS on Supabase
-- Tenant isolation via business_id + RLS, keyed off auth.uid() through profiles.

create table businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  business_id uuid not null references businesses(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'member')),
  full_name text,
  created_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  name text not null,
  phone text,
  email text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

create table estimates (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'sent', 'approved', 'declined')),
  total numeric(12,2) not null default 0,
  valid_until date,
  created_at timestamptz not null default now()
);

create table estimate_line_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  estimate_id uuid not null references estimates(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  type text not null default 'other' check (type in ('labor', 'material', 'other'))
);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  estimate_id uuid references estimates(id) on delete set null,
  title text not null,
  description text,
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
  scheduled_date date not null,
  scheduled_time text,
  crew_notes text,
  created_at timestamptz not null default now()
);

create table job_notes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table time_entries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  worker_name text not null,
  hours numeric(6,2) not null,
  date date not null,
  notes text,
  created_at timestamptz not null default now()
);

create table job_photos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  url text not null,
  type text not null default 'progress' check (type in ('before', 'after', 'progress')),
  caption text,
  created_at timestamptz not null default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  job_id uuid references jobs(id) on delete set null,
  estimate_id uuid references estimates(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  total numeric(12,2) not null default 0,
  amount_paid numeric(12,2) not null default 0,
  balance_due numeric(12,2) not null default 0,
  due_date date,
  notes text,
  created_at timestamptz not null default now()
);

create table invoice_line_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  invoice_id uuid not null references invoices(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  type text not null default 'other' check (type in ('labor', 'material', 'other'))
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references businesses(id) on delete cascade,
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount numeric(12,2) not null,
  payment_method text not null check (payment_method in ('cash', 'check', 'card', 'bank_transfer', 'other')),
  payment_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

-- Indexes for the tenant-scoped foreign keys every list screen filters on
create index on profiles (business_id);
create index on customers (business_id);
create index on estimates (business_id, customer_id);
create index on estimate_line_items (estimate_id);
create index on jobs (business_id, customer_id);
create index on job_notes (job_id);
create index on time_entries (job_id);
create index on job_photos (job_id);
create index on invoices (business_id, customer_id);
create index on invoice_line_items (invoice_id);
create index on payments (invoice_id);

-- Row Level Security: every tenant-scoped table is gated on the caller's business_id
alter table businesses enable row level security;
alter table profiles enable row level security;
alter table customers enable row level security;
alter table estimates enable row level security;
alter table estimate_line_items enable row level security;
alter table jobs enable row level security;
alter table job_notes enable row level security;
alter table time_entries enable row level security;
alter table job_photos enable row level security;
alter table invoices enable row level security;
alter table invoice_line_items enable row level security;
alter table payments enable row level security;

create policy "own business" on businesses
  for all using (id = (select business_id from profiles where id = auth.uid()));

create policy "own profile row" on profiles
  for all using (id = auth.uid());

create policy "tenant isolation" on customers
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on estimates
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on estimate_line_items
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on jobs
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on job_notes
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on time_entries
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on job_photos
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on invoices
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on invoice_line_items
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

create policy "tenant isolation" on payments
  for all using (business_id = (select business_id from profiles where id = auth.uid()));

-- New signup: create the business + profile row together (RevenueCat handles the paywall separately)
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_business_id uuid;
begin
  insert into businesses (name) values (coalesce(new.raw_user_meta_data->>'business_name', 'My Business'))
    returning id into new_business_id;

  insert into profiles (id, business_id, role, full_name)
  values (new.id, new_business_id, 'owner', new.raw_user_meta_data->>'full_name');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
