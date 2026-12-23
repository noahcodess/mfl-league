-- one full league year with the league's real functions: offseason, then made-up results that follow team strength
create or replace function public.lab_log(p text) returns void language plpgsql as $$ begin insert into public.lab_out values (p); end $$;
create table if not exists public.lab_out(t text);
create table if not exists public.lab_teams(season int, stage text, team text, st numeric, rk int, pay int, n int, wins int, elite int, over int);
create or replace function public.lab_note(p_stage text) returns void language sql as $$
 insert into public.lab_teams select public.setting_int('current_season'), p_stage, t.id, public.team_strength(t.id), public.team_strength_rank(t.id), public.team_cap_committed(t.id), public.team_roster_count(t.id), null,
  (select count(*) from public.players p where p.team_id=t.id and p.stars>=4.5), 0 from public.teams t $$;
create or replace function public.lab_year() returns void language plpgsql as $$
declare s int; i int; t0 timestamptz:=clock_timestamp();
begin
  perform public.advance_offseason_core(); -- birthday
  perform public.advance_offseason_core(); -- contracts end
  perform public.lab_note('expired');
  perform public.advance_offseason_core(); -- bots re-sign, market opens
  perform public.lab_note('resigned');
  for i in 1..public.setting_int('fa_rounds') loop perform public.run_fa_round_core(); perform public.lab_note('fa'||i); end loop;
  perform public.advance_offseason_core(); -- draft, fill
  perform public.advance_offseason_core(); -- camp
  s := public.setting_int('current_season');
  perform public.lab_note('season');
  -- a 12 game season decided by strength plus luck
  delete from public.team_seasons where season=s;
  with g as (select a.id h,b.id aw, public.team_strength(a.id) sa, public.team_strength(b.id) sb, row_number() over (partition by a.id order by random()) k from public.teams a join public.teams b on a.id<>b.id),
  r as (select h, (sa-sb)*14 + (random()+random()+random()-1.5)*22 m from g where k<=12)
  insert into public.team_seasons(team_id,season,wins,losses,conf_wins,conf_losses,points_for,points_against,playoff)
  select h,s,count(*) filter(where m>0),count(*) filter(where m<=0),0,0,(240+sum(m)/2)::int,(240-sum(m)/2)::int,'missed' from r group by h;
  update public.team_seasons x set playoff=case when y.r=1 then 'champion' when y.r=2 then 'craft_bowl_loss' when y.r<=4 then 'conference' when y.r<=8 then 'divisional' else 'missed' end
   from (select team_id,row_number() over(order by wins*1.0+random()*3 desc) r from public.team_seasons where season=s) y where x.season=s and y.team_id=x.team_id;
  update public.lab_teams l set wins=x.wins from public.team_seasons x where l.season=s and l.stage='season' and x.season=s and x.team_id=l.team;
  update public.league_settings set value='"offseason"' where key='phase';
  update public.league_settings set value='0' where key='offseason_step';
  update public.league_settings set value='0' where key='current_week';
  update public.league_settings set value=to_jsonb(s+1) where key='current_season';
  delete from public.league_snapshots; 
  perform public.lab_log(format('season %s took %s', s, clock_timestamp()-t0));
end $$;
