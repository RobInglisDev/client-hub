-- Section 4: the app can add, edit and delete clients.
-- TEMPORARY until the login step: the app has no sign-in yet, so these rules let the app's server
-- write clients. The site itself is behind Vercel's own sign-in, and the key is used on the server only.
-- At the login step these are replaced by owner-only rules.
grant insert, update, delete on clienthub.clients to anon, authenticated;

create policy "add (before login step)" on clienthub.clients
  for insert to anon, authenticated with check (true);
create policy "edit (before login step)" on clienthub.clients
  for update to anon, authenticated using (true) with check (true);
create policy "delete (before login step)" on clienthub.clients
  for delete to anon, authenticated using (true);
