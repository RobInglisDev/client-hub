-- Optional deduction on an invoice, such as a host venue's commission.
-- subtotal = sum of the lines; deduction_amount = a percentage of the subtotal or a fixed rand amount;
-- total (the amount due, used everywhere) = subtotal - deduction_amount. All worked out here.
alter table clienthub.invoices
  add column subtotal numeric(12,2) not null default 0,
  add column deduction_label text,
  add column deduction_kind text check (deduction_kind in ('percent', 'amount')),
  add column deduction_value numeric(12,2) check (deduction_value >= 0),
  add column deduction_amount numeric(12,2) not null default 0,
  add constraint invoices_deduction_complete check (
    (deduction_kind is null and deduction_value is null and deduction_label is null)
    or (deduction_kind is not null and deduction_value is not null and deduction_label is not null)
  ),
  add constraint invoices_deduction_percent check (deduction_kind <> 'percent' or deduction_value <= 100);

update clienthub.invoices set subtotal = total where subtotal <> total;

create or replace function clienthub.apply_invoice_deduction()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.deduction_amount := case
    when new.deduction_kind = 'percent' then round(new.subtotal * new.deduction_value / 100, 2)
    when new.deduction_kind = 'amount' then least(new.deduction_value, new.subtotal)
    else 0 end;
  new.total := new.subtotal - new.deduction_amount;
  return new;
end;
$$;
create trigger invoices_deduction before insert or update on clienthub.invoices
  for each row execute function clienthub.apply_invoice_deduction();

-- Lines now set the subtotal; the trigger above turns it into the total.
create or replace function clienthub.refresh_invoice_total()
returns trigger language plpgsql set search_path = '' as $$
declare target uuid := coalesce(new.invoice_id, old.invoice_id);
begin
  update clienthub.invoices i
     set subtotal = coalesce((select sum(l.amount) from clienthub.invoice_lines l where l.invoice_id = target), 0)
   where i.id = target;
  return null;
end;
$$;

-- Add the new columns to the overview view, after the existing ones (no drop needed).
create or replace view clienthub.invoice_overview with (security_invoker = true) as
select i.id, i.invoice_number, i.project_id, i.client_id, i.issue_date, i.due_date, i.status,
       i.paid_date, i.total, i.notes, i.created_at, i.updated_at, i.client_reference,
       case when i.status = 'paid' then 'paid'
            when i.due_date < current_date then 'overdue'
            else 'pending' end as display_status,
       i.subtotal, i.deduction_label, i.deduction_kind, i.deduction_value, i.deduction_amount
  from clienthub.invoices i;
