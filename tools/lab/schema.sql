-- Step 1 of building the private practice copy: run this on the live DB with execute_sql (_save_result_to_file: true). Read-only: tables, functions, triggers, no rows.
select jsonb_build_object(
 'types', (select jsonb_agg(jsonb_build_object('n', t.typname, 'l', (select jsonb_agg(e.enumlabel order by e.enumsortorder) from pg_enum e where e.enumtypid = t.oid))) from pg_type t where t.typnamespace = 'public'::regnamespace and t.typtype = 'e'),
 'seqs', (select jsonb_agg(relname) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'S'),
 'views', (select jsonb_agg(jsonb_build_object('n', viewname, 'd', definition)) from pg_views where schemaname = 'public'),
 'fns', (select jsonb_agg(pg_get_functiondef(p.oid) order by p.proname) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')),
 'tables', (select jsonb_agg(jsonb_build_object('t', c.relname,
   'cols', (select jsonb_agg(jsonb_build_object('n', a.attname, 'ty', format_type(a.atttypid, a.atttypmod), 'gen', a.attgenerated, 'id', nullif(a.attidentity, ''), 'nn', a.attnotnull, 'd', pg_get_expr(d.adbin, d.adrelid)) order by a.attnum) from pg_attribute a left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum where a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped),
   'cons', (select jsonb_agg(jsonb_build_object('n', conname, 't', contype, 'd', pg_get_constraintdef(oid))) from pg_constraint where conrelid = c.oid and contype in ('p', 'u', 'c', 'f')),
   'idx', (select jsonb_agg(pg_get_indexdef(i.indexrelid)) from pg_index i where i.indrelid = c.oid and not exists (select 1 from pg_constraint k where k.conindid = i.indexrelid)),
   'trg', (select jsonb_agg(pg_get_triggerdef(oid)) from pg_trigger where tgrelid = c.oid and not tgisinternal)) order by c.relname)
  from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r')) j;
