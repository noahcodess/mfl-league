create or replace function public.lab_off() returns void language plpgsql as $$
declare i int; begin
  perform public.advance_offseason_core(); perform public.advance_offseason_core(); perform public.lab_note('expired');
  insert into public.lab_tal select public.setting_int('current_season'),'up',p.id,p.team_id,p.stars,p.age,p.depth,p.draft_round,p.rookie_season,null from public.players p where p.status='active' and not exists (select 1 from public.contracts c where c.player_id=p.id and c.status='active');
  perform public.advance_offseason_core(); perform public.lab_note('resigned');
  for i in 1..public.setting_int('fa_rounds') loop perform public.run_fa_round_core(); end loop;
  perform public.advance_offseason_core(); perform public.advance_offseason_core();
  for i in 1..6 loop perform public.bot_weekly(); end loop;
  perform public.lab_note('season');
  insert into public.lab_tal select public.setting_int('current_season'),'on',p.id,p.team_id,p.stars,p.age,p.depth,p.draft_round,p.rookie_season,c.source from public.players p left join public.contracts c on c.player_id=p.id and c.status='active' where p.status='active';
end $$;
create table if not exists public.lab_tal(season int, stage text, id text, team text, stars numeric, age int, depth text, dr int, rs int, src text);
create or replace function public.lab_dump() returns json language sql as $$ select json_build_object(
 'teams',(select json_agg(json_build_object('id',id,'conference',conference,'name',name)) from public.teams),
 'players',(select json_agg(json_build_object('id',p.id,'teamId',p.team_id,'name',p.name,'position',p.position,'depth',p.depth,'slot',p.slot,'stars',p.stars,'age',p.age,'mood',p.mood,'status',p.status,'height',p.height_in,'weight',p.weight_lb,'r',a.ratings,'style',a.style)) from public.players p left join public.player_attributes a on a.player_id=p.id where p.status='active'),
 'coaches',(select json_object_agg(team_id,json_build_object('scheme',scheme,'ratings',ratings,'archetype',brain->>'archetype')) from public.coaches), 'last',(select json_object_agg(team_id,wins) from public.team_seasons where season=public.setting_int('current_season')-1), 'season',public.setting_int('current_season')) $$;
create or replace function public.lab_end(j jsonb) returns void language plpgsql as $$
declare s int:=public.setting_int('current_season'); begin
  delete from public.team_seasons where season=s;
  insert into public.team_seasons(team_id,season,wins,losses,conf_wins,conf_losses,points_for,points_against,playoff) select x->>'t',s,(x->>'w')::int,(x->>'l')::int,0,0,(x->>'pf')::int,(x->>'pa')::int,x->>'po' from jsonb_array_elements(j) x;
  update public.lab_teams l set wins=x.wins from public.team_seasons x where l.season=s and l.stage='season' and x.season=s and x.team_id=l.team;
  update public.league_settings set value='"offseason"' where key='phase'; update public.league_settings set value='0' where key in ('offseason_step','current_week');
  update public.league_settings set value=to_jsonb(s+1) where key='current_season'; perform public.ensure_future_picks(); delete from public.league_snapshots; delete from public.inbox;
end $$;
