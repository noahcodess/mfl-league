-- The draft show speeds up as it goes: picks 1-10 and the rest of round 1 as before, the first 6 picks of round 2 walk out quickly (7 seconds), everybody
-- after that is shown on the big screen (5 seconds, 4 from round 3 on). The next clock waits exactly as long as the show takes (src/lib/draftClock.js).
insert into public.league_settings (key, value) values ('draft_walk_slots', '6'), ('draft_reveal_seconds_walk', '7'), ('draft_reveal_seconds_late', '4')
on conflict (key) do update set value = excluded.value;

create or replace function public.draft_announce_pick(p_sel bigint, p_countdown integer) returns void
language plpgsql security definer set search_path to '' as $function$
declare s public.draft_selections; secs int; loud int := public.setting_int('draft_announce_rounds');
begin
  select * into s from public.draft_selections where id = p_sel;
  perform public.draft_finalize(s.id);
  update public.draft_selections set reveal_at = now() + make_interval(secs => p_countdown) where id = s.id;
  secs := case when s.pick_no <= 10 then public.setting_int('draft_reveal_seconds_top10')
               when s.round <= loud then public.setting_int('draft_reveal_seconds_r1')
               when s.round > loud + 1 then public.setting_int('draft_reveal_seconds_late')
               when s.slot <= public.setting_int('draft_walk_slots') then public.setting_int('draft_reveal_seconds_walk')
               else public.setting_int('draft_reveal_seconds') end;
  perform public.draft_advance(s.season, p_countdown + secs);
end $function$;
