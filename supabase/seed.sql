-- Sample data for the first build. Safe to clear before real use:
--   truncate clienthub.invoice_lines, clienthub.invoices, clienthub.projects, clienthub.clients;
with c as (
  insert into clienthub.clients (company_name, contact_name, email, phone, status, notes) values
    ('Apex Innovations', 'John Doe', 'john@apexinnovations.co.za', '021 555 0192', 'active', 'Website and brand work. Prefers email.'),
    ('Horizon Media', 'Thandi Nkosi', 'thandi@horizonmedia.co.za', '011 555 0148', 'active', 'Retainer for campaign strategy.'),
    ('Karoo Coffee Co.', 'Pieter van Wyk', 'pieter@karoocoffee.co.za', '023 555 0117', 'active', 'Small roastery, three outlets.'),
    ('Fynbos Design Studio', 'Aisha Patel', 'aisha@fynbosdesign.co.za', '021 555 0163', 'lead', 'Met at the Cape Town meetup. Interested in automation.'),
    ('Highveld Logistics', 'Sipho Mahlangu', 'sipho@highveldlogistics.co.za', '012 555 0175', 'inactive', 'Project finished in 2026. Check in next year.')
  returning id, company_name
), p as (
  insert into clienthub.projects (client_id, name, status, due_date, budget, notes)
  select c.id, v.name, v.status, v.due::date, v.budget, v.notes
    from (values
      ('Apex Innovations', 'Website redesign v2', 'in_progress', '2027-01-31', 8500.00, 'Phase 1 design done.'),
      ('Apex Innovations', 'AI chatbot pilot', 'not_started', '2027-03-15', 12000.00, null),
      ('Horizon Media', 'Brand strategy campaign', 'in_progress', '2027-02-14', 15000.00, 'Monthly check-ins.'),
      ('Karoo Coffee Co.', 'Online ordering setup', 'completed', '2026-11-30', 6200.00, 'Live since November.'),
      ('Karoo Coffee Co.', 'Loyalty app prototype', 'on_hold', '2027-04-30', 9500.00, 'Waiting on budget approval.'),
      ('Highveld Logistics', 'Route planning dashboard', 'completed', '2026-10-15', 25000.00, null),
      ('Fynbos Design Studio', 'Workflow automation audit', 'not_started', '2027-02-28', 4000.00, 'Proposal sent.')
    ) as v(client, name, status, due, budget, notes)
    join c on c.company_name = v.client
  returning id, name
), i as (
  insert into clienthub.invoices (project_id, client_id, issue_date, due_date, status, paid_date)
  select p.id, null, v.issued::date, v.due::date, v.status, v.paid::date
    from (values
      (1, 'Route planning dashboard', '2026-09-01', '2026-09-30', 'paid', '2026-09-25'),
      (2, 'Route planning dashboard', '2026-10-15', '2026-11-14', 'paid', '2026-11-10'),
      (3, 'Online ordering setup', '2026-11-01', '2026-11-30', 'paid', '2026-11-28'),
      (4, 'Website redesign v2', '2026-11-10', '2026-12-10', 'pending', null),
      (5, 'Brand strategy campaign', '2026-11-20', '2026-12-20', 'paid', '2026-12-18'),
      (6, 'Website redesign v2', '2026-12-01', '2026-12-31', 'pending', null),
      (7, 'Brand strategy campaign', '2026-12-15', '2027-01-14', 'pending', null),
      (8, 'Online ordering setup', '2026-11-15', '2026-12-15', 'pending', null)
    ) as v(n, project, issued, due, status, paid)
    join p on p.name = v.project
    order by v.n
  returning id, project_id, issue_date
)
select count(*) from i;

insert into clienthub.invoice_lines (invoice_id, position, description, quantity, unit_price)
select i.id, v.pos, v.descr, v.qty, v.price
  from (values
    ('INV-0001', 1, 'Discovery and data mapping', 1, 10000.00),
    ('INV-0002', 1, 'Dashboard build and handover', 1, 15000.00),
    ('INV-0003', 1, 'Online ordering setup', 1, 4700.00),
    ('INV-0003', 2, 'Staff training session', 3, 500.00),
    ('INV-0004', 1, 'Phase 1 design', 1, 5000.00),
    ('INV-0005', 1, 'Strategy workshop and report', 1, 7500.00),
    ('INV-0006', 1, 'Phase 2 build', 1, 3500.00),
    ('INV-0007', 1, 'Campaign planning', 1, 7500.00),
    ('INV-0008', 1, 'Support hours', 4, 450.00)
  ) as v(num, pos, descr, qty, price)
  join clienthub.invoices i on i.invoice_number = v.num;
