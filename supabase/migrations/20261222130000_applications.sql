-- Applications: what a project produces, which lives on after the project ends.
-- A client has many applications. A project can link to one application (creating or changing it).

create table clienthub.applications (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clienthub.clients(id) on delete restrict,
  name text not null check (length(trim(name)) > 0),
  app_type text not null default 'web' check (app_type in ('web','phone','other')),
  status text not null default 'in_development'
    check (status in ('in_development','live','retired')),
  live_url text,
  code_url text,
  go_live_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on clienthub.applications (client_id);
create trigger applications_touch before update on clienthub.applications
  for each row execute function clienthub.touch_updated_at();

alter table clienthub.applications enable row level security;
grant select, insert, update, delete on clienthub.applications to anon, authenticated;
create policy "read (first build, sample data)" on clienthub.applications for select to anon, authenticated using (true);
-- TEMPORARY until the login step, like the other tables.
create policy "add (before login step)" on clienthub.applications for insert to anon, authenticated with check (true);
create policy "edit (before login step)" on clienthub.applications for update to anon, authenticated using (true) with check (true);
create policy "delete (before login step)" on clienthub.applications for delete to anon, authenticated using (true);

-- Projects: the stage of the work, and the application it creates or changes (optional).
alter table clienthub.projects
  add column application_id uuid references clienthub.applications(id) on delete set null,
  add column stage text not null default 'design'
    check (stage in ('design','build','test','deploy','hypercare','done'));
create index on clienthub.projects (application_id);

-- A project may only link to an application of the same client.
create or replace function clienthub.check_project_application()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.application_id is not null and not exists (
    select 1 from clienthub.applications a
    where a.id = new.application_id and a.client_id = new.client_id
  ) then
    raise exception 'The application belongs to a different client' using errcode = '23514';
  end if;
  return new;
end;
$$;
create trigger projects_application_client before insert or update of application_id, client_id
  on clienthub.projects for each row execute function clienthub.check_project_application();

-- Sample data (cleared with the rest before real use).
update clienthub.projects set stage = case status
  when 'completed' then 'done' when 'in_progress' then 'build' else 'design' end;

insert into clienthub.applications (client_id, name, app_type, status, live_url, go_live_date, notes)
select c.id, v.name, v.app_type, v.status, v.live_url, v.go_live::date, v.notes
from (values
  ('Apex Innovations', 'Apex website', 'web', 'live', 'https://example.com/apex', '2025-06-01', 'Redesign under way.'),
  ('Apex Innovations', 'Apex support chatbot', 'web', 'in_development', null, null, null),
  ('Highveld Logistics', 'Route planner', 'web', 'live', 'https://example.com/routes', '2026-10-20', null),
  ('Karoo Coffee Co.', 'Online ordering', 'web', 'live', 'https://example.com/karoo', '2026-11-25', null),
  ('Karoo Coffee Co.', 'Loyalty app', 'phone', 'in_development', null, null, 'Prototype on hold.')
) as v(client, name, app_type, status, live_url, go_live, notes)
join clienthub.clients c on c.company_name = v.client;

update clienthub.projects p set application_id = a.id
from clienthub.applications a
where a.client_id = p.client_id and (p.name, a.name) in (
  ('Website redesign v2', 'Apex website'),
  ('AI chatbot pilot', 'Apex support chatbot'),
  ('Route planning dashboard', 'Route planner'),
  ('Online ordering setup', 'Online ordering'),
  ('Loyalty app prototype', 'Loyalty app')
);
