-- Simming the rest of a draft re-ranked every team after every pick. Now it does it once at the end, so "Sim to" (and the Draft Desk's sim button) can't run out of time.
create or replace function public.draft_sim_to_end() returns jsonb language plpgsql security definer set search_path to '' as $$
declare s int := public.setting_int('current_season'); n int;
begin
  if not public.is_commissioner() then raise exception 'not allowed'; end if;
  if not exists (select 1 from public.draft_room where season = s) then raise exception 'Start the draft first'; end if;
  perform set_config('mfl.bulk', 'on', true); n := public.draft_finish_all(s); perform set_config('mfl.bulk', 'off', true); perform public.refresh_team_ratings();
  return jsonb_build_object('picks', n);
end $$;
