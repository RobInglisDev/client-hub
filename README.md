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
