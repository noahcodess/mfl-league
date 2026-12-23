create or replace function public.is_commissioner() returns boolean language sql stable as $$ select true $$;
create or replace function public.my_team_id() returns text language sql stable as $$ select current_setting('lab.team', true) $$;
set lab.team='snm';
do $$ declare a text; b text; c text; g bigint; i int; p public.players; s int := setting_int('current_season'); begin
 raise notice 'phase % step % season %', (select value from league_settings where key='phase'), setting_int('offseason_step'), s;
 select id into a from players where team_id='snm' and position='WR' and depth='starter' limit 1; select id into b from players where team_id='snm' and position='WR' and depth='backup' limit 1; select id into c from players where team_id='snm' and position='CB' and depth='starter' limit 1;
 for i in 1..12 loop
  insert into games(season,week,home_team,away_team,kind,status,home_score,away_score) values (s-1,i,'snm','crf','regular','final',20,10) returning id into g;
  if i<=12 then insert into player_game_stats values (g,b,'snm',s-1,i,case when i<=2 then '{"gp":1,"snaps":60}' else '{"gp":1}' end::jsonb); end if;
  if i>4 then insert into player_game_stats values (g,a,'snm',s-1,i,'{"gp":1,"snaps":60}'); end if;
  if i<=6 then insert into player_game_stats values (g,c,'snm',s-1,i,'{"gp":1,"snaps":60}'); end if;
 end loop;
 insert into player_injuries(game_id,player_id,team_id,season,week,type,label,part,severity,weeks,return_week) values (g,a,'snm',s-1,1,'hamstring','Hamstring','leg','Moderate',4,5);
 for p in select * from players where id in (a,b,c) loop raise notice '% % % share %', p.name,p.position,p.depth,playing_share(p); end loop;
 -- a 4 star who loves to play and sat 10 of 12
 update players set stars=4.5 where id=b; update player_traits set playing_time=0.7, money=0.15, legacy=0.15, archetype='none' where player_id=b;
 select * into p from players where id=b; raise notice 'benched star: %', stay_calc(p); raise notice 'mood: %', mood_calc(b, team_morale_ctx('snm'));
 raise notice 'mood on a losing team: %', mood_calc(b, team_morale_ctx('snm')||'{"q":-0.3,"rank":11}');
 update player_traits set playing_time=0.15, money=0.15, legacy=0.7 where player_id=b; raise notice 'just wants to win: % | %', stay_calc(p), mood_calc(b, team_morale_ctx('snm'));
 -- pester
 raise notice 'pester none %', fa_pester(b,'snm');
end $$;
do $$ declare x text; begin perform sandbox_enter(); insert into team_specialists values ('snm','xx') on conflict (team_id) do update set returner='xx'; perform set_returner((select id from players where team_id='snm' and position='WR' limit 1)); raise notice 'during: %', (select returner from team_specialists where team_id='snm'); perform sandbox_exit(); raise notice 'after: %', (select count(*) from team_specialists); end $$;
