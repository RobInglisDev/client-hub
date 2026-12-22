-- An invoice always has a client; the project is optional (small jobs, monthly support).
-- With a project, the client still comes from the project.
alter table clienthub.invoices alter column project_id drop not null;

create or replace function clienthub.invoice_client_from_project()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.project_id is not null then
    select p.client_id into new.client_id from clienthub.projects p where p.id = new.project_id;
    if new.client_id is null then
      raise exception 'Project not found' using errcode = '23503';
    end if;
  elsif new.client_id is null then
    raise exception 'An invoice needs a client' using errcode = '23502';
  end if;
  return new;
end;
$$;
