-- a coach who knows every hidden number: signs his own at the exact lowest price, best stars per dollar, and always bids just enough
set check_function_bodies=off;
insert into auth.users values ('00000000-0000-0000-0000-000000000001','c'),('00000000-0000-0000-0000-000000000002','h') on conflict do nothing;
create or replace function public.is_commissioner() returns boolean language sql stable as $$ select true $$;
create or replace function public.is_bot_team(p_team text) returns boolean language sql stable as $$ select p_team <> current_setting('lab.team') $$;
create or replace function public.my_team_id() returns text language sql stable as $$ select current_setting('lab.team') $$;
create or replace function public.my_coach_team() returns text language sql stable as $$ select current_setting('lab.team') $$;
create or replace function public.lab_best(p public.players, tm text, rl text, out y int, out c int) language plpgsql as $$
declare k int; v int; bst numeric:=9e9; begin
 for k in 1..public.max_years(p) loop v:=public.required_price(p,tm,k,rl); if v*k<=1000000 and v*(1-0.03*k)<bst then bst:=v*(1-0.03*k); y:=k; c:=v; end if; end loop; end $$;
create or replace function public.lab_resign() returns void language plpgsql as $$
declare tm text:=current_setting('lab.team'); r record; p public.players; b record; rl text; j jsonb; room int; have int; n record;
begin
 for r in select q.id from public.players q left join public.player_potential pp on pp.player_id=q.id where q.team_id=tm and q.status='active' and not exists(select 1 from public.contracts c where c.player_id=q.id and c.status='active') order by q.stars*2+greatest(0,coalesce(pp.potential,q.stars)-q.stars)*1.5-(q.age>=26)::int*.5 desc loop
  select * into p from public.players where id=r.id;
  have:=(select count(*) from public.contracts where team_id=tm and status='active')+(select count(*) from public.negotiations where team_id=tm and status='agreed');
  room:=4000000-public.team_cap_committed(tm)-public.rookie_reserve(tm)-30000*greatest(0,40-have);
  rl:=case when (select count(*) from public.players x where x.team_id=tm and x.position=p.position and x.stars>p.stars and x.status='active') < (select starters from public.roster_template where position=p.position) then 'starter' else 'backup' end;
  b:=public.lab_best(p,tm,rl);
  continue when b.c is null or b.c>room or (rl='backup' and b.c>50000) or p.stars<3 or b.c>public.market_value(p)*2;
  begin j:=public.negotiate_resign(p.id,b.y,b.c,rl); if j->>'result' not in ('accepted','walked') then perform public.lab_log('ODD '||j::text); end if; exception when others then perform public.lab_log('ERR '||sqlerrm); end;
 end loop;
 for n in select id from public.negotiations where status='agreed' loop perform public.review_deal(n.id,true,null); end loop;
end $$;
create or replace function public.lab_bid() returns void language plpgsql as $$
declare tm text:=current_setting('lab.team'); r record; p public.players; b record; room int; lim int:=public.fa_offer_limit(tm); sent int:=0; c int; rl text; have int; w numeric; st int; spots int;
begin
 for r in select q.id,q.position from public.players q where q.status='free_agent' order by q.stars desc, q.age limit 150 loop
  exit when sent>=lim; spots:=45-public.team_roster_count(tm)-public.pick_count(tm)-sent; exit when spots<=0;
  select * into p from public.players where id=r.id;
  select starters into st from public.roster_template where position=p.position;
  select count(*),min(s) into have,w from (select x.stars s from public.players x where x.team_id=tm and x.position=p.position and x.status='active' order by x.stars desc limit st) z;
  continue when have>=st and w>=p.stars and (select count(*) from public.players x where x.team_id=tm and x.position=p.position and x.status='active')>=st*2;
  rl:=case when have<st or w<p.stars then 'starter' else 'backup' end;
  b:=public.lab_best(p,tm,rl); continue when b.c is null or b.c>=1000000;
  c:=public.round5k(b.c*public.fa_desperation(public.setting_int('fa_round')+1)*(case when p.stars>=3.5 then 1.16 else 1.05 end));
  room:=4000000-public.team_cap_committed(tm)-public.rookie_reserve(tm)-coalesce((select sum(per_year) from public.fa_offers where team_id=tm and status='open'),0)-25000*greatest(0,spots-5);
  continue when c>room or c*b.y>1000000 or (rl='backup' and c>45000);
  begin perform public.make_fa_offer(p.id,b.y,c,rl); sent:=sent+1; exception when others then null; end;
 end loop;
end $$;
create or replace function public.lab_approve() returns void language plpgsql as $$ declare n record; begin for n in select id from public.negotiations where status='agreed' loop perform public.review_deal(n.id,true,null); end loop; end $$;
create or replace function public.lab_year() returns void language plpgsql as $$
declare d text; begin
 d:=(select prosrc from pg_proc where proname='lab_year0'); perform public.lab_year0(); end $$;
create or replace function public.lab_year0() returns void language plpgsql as $$
declare s int; i int; t0 timestamptz:=clock_timestamp();
begin
  perform public.advance_offseason_core(); -- birthday
  perform public.advance_offseason_core(); -- contracts end
  perform public.lab_note('expired');
  perform public.lab_resign();
  perform public.advance_offseason_core(); -- bots re-sign, market opens
  perform public.lab_note('resigned');
  for i in 1..public.setting_int('fa_rounds') loop perform public.lab_bid(); perform public.run_fa_round_core(); perform public.lab_approve(); perform public.lab_note('fa'||i); end loop;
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
