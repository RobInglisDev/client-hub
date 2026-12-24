-- Lock down: the temporary open policies from before login now allow Client Hub members only.
-- Nothing is deleted; each policy is changed in place, and anonymous visitors lose all access.
do $$
declare p record;
begin
  for p in
    select tablename, policyname, cmd from pg_policies
     where schemaname = 'clienthub' and tablename <> 'members'
  loop
    if p.cmd in ('SELECT', 'DELETE') then
      execute format('alter policy %I on clienthub.%I to authenticated using (clienthub.is_member())',
                     p.policyname, p.tablename);
    elsif p.cmd = 'INSERT' then
      execute format('alter policy %I on clienthub.%I to authenticated with check (clienthub.is_member())',
                     p.policyname, p.tablename);
    else
      execute format('alter policy %I on clienthub.%I to authenticated using (clienthub.is_member()) with check (clienthub.is_member())',
                     p.policyname, p.tablename);
    end if;
    execute format('alter policy %I on clienthub.%I rename to %I', p.policyname, p.tablename,
                   'members ' || lower(p.cmd));
  end loop;
end $$;

revoke all on all tables in schema clienthub from anon;
revoke usage on schema clienthub from anon;
