-- Rob's own business details, printed on every invoice. One row only.
-- The app can read them but not change them: there are no insert, update or delete policies,
-- so while the site has no login, a visitor cannot change the bank account clients pay into.
-- The real values are entered directly in the database, never in this repository.
create table clienthub.business_profile (
  id boolean primary key default true check (id), -- forces a single row
  name text not null,
  address text,
  phone text,
  email text,
  bank_name text,
  account_name text,
  account_number text,
  branch_code text,
  updated_at timestamptz not null default now()
);
alter table clienthub.business_profile enable row level security;
revoke all on clienthub.business_profile from anon, authenticated;
grant select on clienthub.business_profile to anon, authenticated;
create policy "Anyone can read the business details" on clienthub.business_profile
  for select to anon, authenticated using (true);
