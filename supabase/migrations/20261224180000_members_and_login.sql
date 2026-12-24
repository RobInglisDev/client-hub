-- Login for Client Hub. The rob-internal Supabase project is shared with other apps (such as familytree),
-- so being signed in is NOT enough: only people on clienthub.members may see or change Client Hub data.
-- A member is linked to one login (user_id) by hand after they create their account (see README).
create table clienthub.members (
  email text primary key check (email = lower(email)),
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text,
  role text not null default 'member' check (role in ('admin', 'member')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table clienthub.members enable row level security;
revoke all on clienthub.members from anon, authenticated;

-- True only for an active member whose login is linked and whose email is confirmed.
create or replace function clienthub.is_member()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from clienthub.members m
      join auth.users u on u.id = m.user_id
     where m.user_id = (select auth.uid())
       and m.active
       and u.email_confirmed_at is not null
       and (u.banned_until is null or u.banned_until < now())
  );
$$;
revoke all on function clienthub.is_member() from public, anon;
grant execute on function clienthub.is_member() to authenticated;

-- Members can read the member list (for a future People screen); changes are made by hand for now.
create policy "Members read members" on clienthub.members
  for select to authenticated using (clienthub.is_member());
grant select on clienthub.members to authenticated;
