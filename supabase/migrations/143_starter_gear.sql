-- Gear: every player now has a starting look (sleeves, gloves, helmet...) worked out from his id, so nothing has to be stored until
-- somebody changes it. The stored gear had been wiped, which left everyone plain and made every coach request fail with
-- "Nothing changed" (it had nothing to compare to). Same recipe as starterDrip in src/lib/uniformGear.js: keep them in step.
create or replace function public.starter_drip(p_id text, p_position text) returns jsonb
language plpgsql immutable set search_path to '' as $$
declare h bigint := 7; i int; line boolean := p_position in ('OT', 'OG', 'C'); front boolean; helmets text[]; d jsonb;
begin
  front := line or p_position in ('DL', 'DT');
  for i in 1..length(p_id) loop h := (h * 31 + ascii(substr(p_id, i, 1))) % 2147483647; end loop;
  helmets := case when p_position = 'RB' then array['axiom', 'axiom', 'axiom', 'axiom', 'speedflex'] when front then array['f7', 'f7', 'speedflex', 'speedflex', 'axiom'] else array['speedflex', 'speedflex', 'speedflex', 'f7', 'axiom'] end;
  d := jsonb_build_object(
    'helmet', helmets[1 + h % 5],
    'undershirt', (array['none', 'none', 'short', 'short', 'long'])[1 + (h / 7) % 5], 'undershirtColor', (array['black', 'white', 'jersey', 'black'])[1 + (h / 11) % 4],
    'sleeves', case when line then 'none' else (array['none', 'none', 'none', 'both', 'left', 'right'])[1 + (h / 13) % 6] end,
    'sleeveStyle', (array['solid', 'solid', 'stripe', 'two_tone'])[1 + (h / 17) % 4], 'sleeveColor', (array['black', 'white', 'trim', 'jersey'])[1 + (h / 19) % 4], 'sleeveColor2', (array['white', 'trim', 'black'])[1 + (h / 23) % 3],
    'gloves', case when front or p_position = 'DE' then 'both' when p_position = 'QB' then (array['none', 'left', 'right'])[1 + (h / 29) % 3] else (array['both', 'both', 'both', 'none'])[1 + (h / 29) % 4] end,
    'gloveColor', case when front then 'black' else (array['trim', 'white', 'black', 'jersey'])[1 + (h / 31) % 4] end,
    'playsheet', p_position = 'QB' and (h / 37) % 5 <> 4,
    'pants', case when p_position in ('WR', 'CB', 'RB', 'SS') then (array['classic', 'short', 'short'])[1 + (h / 41) % 3] else 'classic' end,
    'compression', (array['none', 'black', 'white', 'trim'])[1 + (h / 43) % 4],
    'legSleeves', (array['none', 'none', 'none', 'both', 'left', 'right'])[1 + (h / 47) % 6], 'legColor', (array['black', 'white', 'trim'])[1 + (h / 53) % 3]);
  if p_id = 'snm-01' then d := d || '{"helmet": "speedflex", "undershirt": "none", "sleeves": "left", "sleeveStyle": "solid", "sleeveColor": "black"}'; end if;
  if p_id = 'snm-03' then d := d || '{"helmet": "f7"}'; end if;
  return d;
end $$;

-- A coach's request compares against what the player is really wearing.
do $do$
declare d text := pg_get_functiondef('public.request_drip_change(text, jsonb, int)'::regprocedure); was text := 'cur := coalesce(cur, clean);';
begin
  if position(was in d) = 0 then raise exception 'request_drip_change has changed: patch it by hand'; end if;
  execute replace(d, was, 'cur := coalesce(cur, public.drip_check(public.starter_drip(p_player, pl.position), pl.position));');
end $do$;
