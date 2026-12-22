-- Sections 5 to 7: the app can add, edit and delete projects, invoices and invoice lines.
-- TEMPORARY until the login step, like the client rules: replaced by owner-only rules there.
grant insert, update, delete on clienthub.projects, clienthub.invoices, clienthub.invoice_lines
  to anon, authenticated;

create policy "add (before login step)" on clienthub.projects for insert to anon, authenticated with check (true);
create policy "edit (before login step)" on clienthub.projects for update to anon, authenticated using (true) with check (true);
create policy "delete (before login step)" on clienthub.projects for delete to anon, authenticated using (true);

create policy "add (before login step)" on clienthub.invoices for insert to anon, authenticated with check (true);
create policy "edit (before login step)" on clienthub.invoices for update to anon, authenticated using (true) with check (true);
create policy "delete (before login step)" on clienthub.invoices for delete to anon, authenticated using (true);

create policy "add (before login step)" on clienthub.invoice_lines for insert to anon, authenticated with check (true);
create policy "edit (before login step)" on clienthub.invoice_lines for update to anon, authenticated using (true) with check (true);
create policy "delete (before login step)" on clienthub.invoice_lines for delete to anon, authenticated using (true);

-- Invoice numbers restart each year: INV-2027-001, INV-2027-002, ...
create table clienthub.invoice_counters (
  year int primary key,
  last_number int not null default 0
);
alter table clienthub.invoice_counters enable row level security;
-- No policies: only the numbering function below (which runs as its owner) touches this table.

create or replace function clienthub.assign_invoice_number()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  y int := extract(year from new.issue_date)::int;
  n int;
begin
  if new.invoice_number is not null and new.invoice_number <> '' then
    return new;
  end if;
  insert into clienthub.invoice_counters as c (year, last_number) values (y, 1)
    on conflict (year) do update set last_number = c.last_number + 1
    returning last_number into n;
  new.invoice_number := 'INV-' || y || '-' || lpad(n::text, 3, '0');
  return new;
end;
$$;
revoke all on function clienthub.assign_invoice_number() from public, anon, authenticated;

alter table clienthub.invoices alter column invoice_number drop default;
create trigger invoices_number before insert on clienthub.invoices
  for each row execute function clienthub.assign_invoice_number();
