set lab.team='snm';
create or replace function public.is_commissioner() returns boolean language sql stable as $$ select true $$;
do $$ declare p record; q jsonb; r jsonb; n record; begin
 update league_settings set value='true' where key='sandbox';
 for n in select id from negotiations where status='agreed' loop perform review_deal(n.id,true,null); end loop;
 perform advance_offseason_core();
 raise notice 'step % open % round %', setting_int('offseason_step'), fa_open(), setting_int('fa_round');
 for p in select * from players where status='free_agent' order by stars desc, random() limit 9 loop q:=fa_quote(p.id);
  raise notice '% % %★ team % ask % need % | % | %', p.name,p.position,p.stars,q->'team',q->'ask',q->'need',(select string_agg((case when (x->>'good')::bool then '+' else '-' end)||(x->>'text'),'; ') from jsonb_array_elements(q->'why') x),(select string_agg((x->>'pct')||'% '||(x->>'text'),'; ') from jsonb_array_elements(q->'prices') x); end loop;
 select * into p from players where status='free_agent' and stars between 2.5 and 3.5 and fa_grudge(players,'snm')=1 order by stars desc limit 1; q:=fa_quote(p.id);
 for i in 1..4 loop perform make_fa_offer(p.id,1,(q->'need'->0)::text::int+i*5000); q:=fa_quote(p.id); raise notice 'change % team % need %', i, q->'team', q->'need'->0; end loop;
 perform make_fa_offer(p.id,1,(q->'need'->0)::text::int*2);
 r := run_fa_round_core(); raise notice '%', r; raise notice 'my deal: %', (select jsonb_agg(to_jsonb(g)-'history') from negotiations g where player_id=p.id and kind='free_agency');
 raise notice 'snm offers this round by bot: %', (select count(*) from fa_offers where team_id='snm' and by_coach is null);
end $$;
