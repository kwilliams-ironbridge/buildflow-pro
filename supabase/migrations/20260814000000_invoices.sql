-- Invoices, line items, and payments tables with tenant isolation via business_id.

create table if not exists invoices (
  id text primary key,
  business_id text not null references public.businesses(id),
  customer_id text not null references public.customers(id),
  job_id text,
  estimate_id text,
  status text not null check (status in ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  total numeric not null,
  amount_paid numeric not null default 0,
  balance_due numeric not null,
  due_date date,
  notes text,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now()
);

create table if not exists invoice_line_items (
  id text primary key,
  invoice_id text not null references invoices(id) on delete cascade,
  description text not null,
  quantity numeric not null,
  unit_price numeric not null,
  total numeric not null
);

create table if not exists payments (
  id text primary key,
  invoice_id text not null references invoices(id) on delete cascade,
  amount numeric not null,
  payment_method text not null check (payment_method in ('cash', 'check', 'card', 'bank_transfer', 'other')),
  payment_date date not null,
  notes text,
  created_at timestamp with time zone not null default now()
);

-- RLS policies: tenant isolation via business_id
alter table invoices enable row level security;
alter table invoice_line_items enable row level security;
alter table payments enable row level security;

-- Invoices policies
create policy "invoices select" on invoices
  for select
  using (
    business_id = (select business_id from profiles where id = auth.uid())
  );

create policy "invoices insert" on invoices
  for insert
  with check (
    business_id = (select business_id from profiles where id = auth.uid())
  );

create policy "invoices update" on invoices
  for update
  using (
    business_id = (select business_id from profiles where id = auth.uid())
  );

-- Line items policies (cascade to invoices' business_id)
create policy "line_items select" on invoice_line_items
  for select
  using (
    invoice_id in (select id from invoices where business_id = (select business_id from profiles where id = auth.uid()))
  );

create policy "line_items insert" on invoice_line_items
  for insert
  with check (
    invoice_id in (select id from invoices where business_id = (select business_id from profiles where id = auth.uid()))
  );

-- Payments policies (cascade to invoices' business_id)
create policy "payments select" on payments
  for select
  using (
    invoice_id in (select id from invoices where business_id = (select business_id from profiles where id = auth.uid()))
  );

create policy "payments insert" on payments
  for insert
  with check (
    invoice_id in (select id from invoices where business_id = (select business_id from profiles where id = auth.uid()))
  );

-- Indexes for performance
create index if not exists invoices_business_id on invoices(business_id);
create index if not exists invoices_customer_id on invoices(customer_id);
create index if not exists invoices_status on invoices(status);
create index if not exists invoice_line_items_invoice_id on invoice_line_items(invoice_id);
create index if not exists payments_invoice_id on payments(invoice_id);
