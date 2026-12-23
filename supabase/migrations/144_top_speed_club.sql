-- Speed 10 is rare: at most 4 players in the league (anybody not retired) can have a 10 in Speed, which is a 98 or better. When a
-- 5th would get there (a player grows, a draft class is made, test mode ends and the real league comes back), he stops at 97, a
-- high 9. Whoever already has one keeps it; if a whole list arrives at once, the fastest 4 keep it, then the most stars. A spot
-- opens up when one of them slows down or retires.
create or replace function public.cap_top_speed() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from arrived n where (n.ratings->>'speed')::int >= 98) then return null; end if;
  update public.player_attributes a
     set ratings = a.ratings || '{"speed": 97}', peaks = case when (a.peaks->>'speed')::int > 97 then a.peaks || '{"speed": 97}' else a.peaks end
    from (select x.player_id, row_number() over (order by (n.player_id is null) desc, (x.ratings->>'speed')::int desc, p.stars desc nulls last, md5(x.player_id::text)) as place
            from public.player_attributes x join public.players p on p.id = x.player_id left join arrived n on n.player_id = x.player_id
           where (x.ratings->>'speed')::int >= 98 and p.status <> 'retired') r
   where r.place > 4 and a.player_id = r.player_id;
  return null;
end $$;
revoke all on function public.cap_top_speed() from public, anon, authenticated;

drop trigger if exists cap_top_speed_new on public.player_attributes;
create trigger cap_top_speed_new after insert on public.player_attributes referencing new table as arrived for each statement execute function public.cap_top_speed();
drop trigger if exists cap_top_speed_grown on public.player_attributes;
create trigger cap_top_speed_grown after update on public.player_attributes referencing new table as arrived for each statement execute function public.cap_top_speed();

-- and anybody over the limit right now
update public.player_attributes set updated_at = updated_at where (ratings->>'speed')::int >= 98;
