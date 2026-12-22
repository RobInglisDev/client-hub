-- Fields printed on the Letterhead invoice. All optional; empty ones are hidden.
alter table clienthub.clients add column billing_address text;
alter table clienthub.invoices add column client_reference text; -- e.g. the client's PO number
alter table clienthub.invoice_lines add column detail text;      -- second, smaller line under a description

-- The overview view lists the invoice columns, so rebuild it to include the new one.
drop view clienthub.invoice_overview;
create view clienthub.invoice_overview with (security_invoker = true) as
select i.*,
       case when i.status = 'paid' then 'paid'
            when i.due_date < current_date then 'overdue'
            else 'pending' end as display_status
  from clienthub.invoices i;
grant select on clienthub.invoice_overview to anon, authenticated;
