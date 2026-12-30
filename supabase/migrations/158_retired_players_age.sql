-- Retired players keep having birthdays: a year older every season, like everybody else (their height and weight stay put). It runs before
-- this year's retirements, so nobody turns two years older at once.
do $$
declare
  d text := pg_get_functiondef('public.advance_offseason_core'::regproc);
  old text := 'update public.players set age = age + 1 where status in (''active'', ''free_agent'') and age is not null and age < 60;';
begin
  if position(old in d) = 0 then raise exception 'the birthday line moved'; end if;
  execute replace(d, old, 'update public.players set age = age + 1 where status = ''retired'' and age is not null;
    ' || old);
end $$;
