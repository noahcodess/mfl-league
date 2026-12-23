create or replace function public.my_team_id() returns text language sql stable as $$ select current_setting('lab.team', true) $$;
create or replace function public.resign_is_open() returns boolean language sql stable as $$ select true $$;
do $$ begin update league_settings set value='"offseason"' where key='phase'; update league_settings set value='0' where key='offseason_step'; perform advance_offseason_core(); perform advance_offseason_core(); end $$;
