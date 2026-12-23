set lab.team='snm';
do $$ declare p record; q jsonb; r jsonb; y int; amt int; begin
 for p in select * from players x where team_id='snm' and status='active' and exists(select 1 from resign_angles a where a.player_id=x.id) order by stars desc limit 6 loop
  q := resign_quote(p.id); raise notice '--- % % %★ team % pat %/% ask % asks % angle % | % | prices %', p.name,p.position,p.stars,q->'team',q->'patience',q->'patience_max',q->'ask',q->'asks',q->>'angle',q->>'open_line',(select string_agg((x->>'pct')||'% '||(x->>'text'),'; ') from jsonb_array_elements(q->'prices') x);
  y := (q->>'years')::int;
  for i in 1..5 loop amt := round5k((q->'asks'->(y-1))::text::numeric*(0.6+0.1*i)); r := negotiate_resign(p.id,y,amt); q := resign_quote(p.id);
   raise notice '  % x% -> % team % pat % ask now % | % | counter %', amt,y,r->>'result',r->'team',r->'patience',q->'asks'->(y-1),r->>'line',r->'counter'; exit when r->>'result' in ('accepted','walked'); end loop;
 end loop; end $$;
