# Client Hub

Rob's internal app for clients, projects, invoices and a dashboard. Built in sections following a client-portal
build video as a map. Next.js + Tailwind, data in the `clienthub` schema of the shared `rob-internal` Supabase
project, hosted on Vercel.

## Run locally
```
npm.cmd install
copy .env.example .env.local   # then fill in the two public Supabase values
npm.cmd run dev
```

## Database
- `supabase/migrations/` holds the tables and rules. Never edit one that has been applied; add a new file.
- `supabase/seed.sql` is the sample data for the first build.
- The `clienthub` schema is exposed to the API with
  `alter role authenticator set pgrst.db_schemas = 'public, graphql_public, clienthub';`

## Status
First build: four read-only screens with sample data. The app is open (no login) and the database allows read-only
access to sample data until the login section.

## Login and members
Client Hub shares the rob-internal Supabase project with other apps (such as familytree), so a login alone
opens nothing: only people on `clienthub.members` (active, with a linked and confirmed login) can see or
change Client Hub data. The database enforces this (`clienthub.is_member()` in every policy); the proxy,
pages and server actions check it too.

**Add a person:** add their email to the members list, ask them to tap "First time here? Create your login"
on the sign-in page, then link the login once you've confirmed it's theirs:
```sql
insert into clienthub.members (email, full_name, role) values ('name@example.com', 'Full Name', 'member');
-- after they create their login:
update clienthub.members m set user_id = u.id from auth.users u
 where u.email = m.email and m.email = 'name@example.com';
```
**Switch someone off:** `update clienthub.members set active = false where email = '...';`
