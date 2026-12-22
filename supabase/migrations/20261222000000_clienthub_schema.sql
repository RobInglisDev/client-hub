-- Client Hub lives in its own schema inside the shared rob-internal project.
create schema if not exists clienthub;

-- Close by default: browsers get nothing until a table opens it.
revoke all on schema clienthub from public;
grant usage on schema clienthub to anon, authenticated, service_role;
alter default privileges in schema clienthub revoke all on tables from anon, authenticated;
alter default privileges in schema clienthub revoke all on functions from public, anon, authenticated;

-- Shared helper: keep updated_at current.
create or replace function clienthub.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Lookup: client statuses (editable later without code changes).
create table clienthub.client_statuses (
  code text primary key,
  label text not null,
  badge text not null default 'neutral' check (badge in ('success','warning','danger','neutral','info')),
  sort_order int not null default 0,
  is_active boolean not null default true
);

insert into clienthub.client_statuses (code, label, badge, sort_order) values
  ('lead', 'Lead', 'info', 1),
  ('active', 'Active', 'success', 2),
  ('inactive', 'Inactive', 'neutral', 3);

create table clienthub.clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (length(trim(company_name)) > 0),
  contact_name text not null check (length(trim(contact_name)) > 0),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone text,
  status text not null default 'lead' references clienthub.client_statuses(code),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table clienthub.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clienthub.clients(id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  status text not null default 'not_started'
    check (status in ('not_started','in_progress','on_hold','completed')),
  due_date date,
  budget numeric(12,2) check (budget is null or budget >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on clienthub.projects (client_id);

create sequence clienthub.invoice_number_seq;

create table clienthub.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique
    default 'INV-' || lpad(nextval('clienthub.invoice_number_seq')::text, 4, '0'),
  project_id uuid not null references clienthub.projects(id) on delete restrict,
  client_id uuid not null references clienthub.clients(id) on delete restrict,
  issue_date date not null default current_date,
  due_date date not null,
  status text not null default 'pending' check (status in ('pending','paid')),
  paid_date date,
  total numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_date >= issue_date),
  check ((status = 'paid') = (paid_date is not null))
);
create index on clienthub.invoices (project_id);
create index on clienthub.invoices (client_id);

create table clienthub.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references clienthub.invoices(id) on delete cascade,
  position int not null default 1,
  description text not null check (length(trim(description)) > 0),
  quantity numeric(12,2) not null default 1 check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  amount numeric(12,2) generated always as (round(quantity * unit_price, 2)) stored
);
create index on clienthub.invoice_lines (invoice_id);

-- An invoice's client always comes from its project.
create or replace function clienthub.invoice_client_from_project()
returns trigger language plpgsql set search_path = '' as $$
begin
  select p.client_id into new.client_id from clienthub.projects p where p.id = new.project_id;
  if new.client_id is null then
    raise exception 'Project not found';
  end if;
  return new;
end;
$$;
create trigger invoices_client_from_project before insert or update of project_id, client_id
  on clienthub.invoices for each row execute function clienthub.invoice_client_from_project();

-- The invoice total is the sum of its lines (no VAT), stored on the invoice.
create or replace function clienthub.refresh_invoice_total()
returns trigger language plpgsql set search_path = '' as $$
declare target uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  update clienthub.invoices i
     set total = coalesce((select sum(l.amount) from clienthub.invoice_lines l where l.invoice_id = target), 0)
   where i.id = target;
  return null;
end;
$$;
create trigger invoice_lines_total after insert or update or delete
  on clienthub.invoice_lines for each row execute function clienthub.refresh_invoice_total();

create trigger clients_touch before update on clienthub.clients
  for each row execute function clienthub.touch_updated_at();
create trigger projects_touch before update on clienthub.projects
  for each row execute function clienthub.touch_updated_at();
create trigger invoices_touch before update on clienthub.invoices
  for each row execute function clienthub.touch_updated_at();

-- Invoices with their display status: unpaid past the due date shows as overdue.
create view clienthub.invoice_overview with (security_invoker = true) as
select i.*,
       case when i.status = 'paid' then 'paid'
            when i.due_date < current_date then 'overdue'
            else 'pending' end as display_status
  from clienthub.invoices i;

-- Row-level security on every table.
alter table clienthub.client_statuses enable row level security;
alter table clienthub.clients enable row level security;
alter table clienthub.projects enable row level security;
alter table clienthub.invoices enable row level security;
alter table clienthub.invoice_lines enable row level security;

-- FIRST BUILD ONLY: sample data, read-only for the app. Replaced by owner-only rules at the login step.
grant select on clienthub.client_statuses, clienthub.clients, clienthub.projects,
  clienthub.invoices, clienthub.invoice_lines, clienthub.invoice_overview to anon, authenticated;
create policy "read (first build, sample data)" on clienthub.client_statuses for select to anon, authenticated using (true);
create policy "read (first build, sample data)" on clienthub.clients for select to anon, authenticated using (true);
create policy "read (first build, sample data)" on clienthub.projects for select to anon, authenticated using (true);
create policy "read (first build, sample data)" on clienthub.invoices for select to anon, authenticated using (true);
create policy "read (first build, sample data)" on clienthub.invoice_lines for select to anon, authenticated using (true);
