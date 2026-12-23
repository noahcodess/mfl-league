# Step 3: turns the two saved query results into lab.sql. python3 load.py <schema result file> <data result file> <lab.sql to write>
# (the files can be the raw tool results or plain JSON)
import json,re,sys
def get(p):
    t=open(p).read()
    try: t=json.loads(t)
    except ValueError: pass
    if isinstance(t,list): t=t[0].get('text',t[0])
    if isinstance(t,str) and t.lstrip().startswith('{"result"'): t=json.loads(t)
    if isinstance(t,dict) and 'result' in t: t=t['result']
    if isinstance(t,str):
        m=re.search(r'<untrusted-data-[^>]+>\n(.*)\n</untrusted-data',t,re.S); t=json.loads(m.group(1))[0]['j']
    return t
S=get(sys.argv[1]); D=get(sys.argv[2])
o=["set check_function_bodies=off;","create schema if not exists auth;create schema if not exists extensions;","create extension if not exists pgcrypto schema extensions;",
"do $$ begin create role anon; exception when others then null; end $$; do $$ begin create role authenticated; exception when others then null; end $$; do $$ begin create role service_role; exception when others then null; end $$;",
"create table auth.users(id uuid primary key, email text);","create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('lab.uid', true),'')::uuid $$;","create function auth.role() returns text language sql stable as $$ select 'authenticated'::text $$;","create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;"]
for t in S['types'] or []: o.append("create type public.%s as enum (%s);"%(t['n'],','.join("'%s'"%x for x in t['l'])))
for s in S['seqs'] or []: o.append(f"create sequence if not exists public.{s};")
late=[];defs=[]
for t in S['tables']:
    cs=[]
    for c in t['cols']:
        x=f'"{c["n"]}" {c["ty"]}'
        if c['gen']=='s': x+=f" generated always as ({c['d']}) stored"
        elif c['d']: defs.append(f"alter table public.{t['t']} alter column \"{c['n']}\" set default {c['d']};")
        if c['nn']: x+=' not null'
        cs.append(x)
        if c['id']: late.append(f"alter table public.{t['t']} alter column {c['n']} add generated {'always' if c['id']=='a' else 'by default'} as identity;")
    late_c=t['cons'] or []
    o.append(f"create table public.{t['t']} ({', '.join(cs)});")
    t['late']=late_c
S['late']=late
# identity needs no pre-made sequence: drop clashes
o.append("\n".join(f+";" for f in S['fns']))
o+=defs
o.append("set session_replication_role=replica;")
for k,rows in D.items():
    if not rows: continue
    cols=[c['n'] for t in S['tables'] if t['t']==k for c in t['cols'] if c['gen']!='s']
    js=json.dumps(rows).replace("$lab$","")
    cl=','.join('"%s"'%c for c in cols)
    o.append(f"insert into public.{k} ({cl}) select {cl} from jsonb_populate_recordset(null::public.{k}, $lab${js}$lab$);")
fk=[]
for t in S['tables']:
    for c in sorted([c for c in t['late'] if c['t']!='t'],key=lambda c:{'p':0,'u':1}.get(c['t'],2)):
        (fk if c['t']=='f' else o).append(f"alter table public.{t['t']} add constraint \"{c['n']}\" {c['d']};")
o+=fk
for t in S['tables']:
    for i in t['idx'] or []: o.append(i.replace('INDEX ','INDEX IF NOT EXISTS ',1)+';')
for s in late:
    m=re.match(r'alter table public\.(\w+) alter column (\w+)',s)
    o.append(f"do $$ begin execute 'drop sequence if exists public.{m[1]}_{m[2]}_seq'; end $$;"); o.append(s)
    o.append(f"select setval(pg_get_serial_sequence('public.{m[1]}','{m[2]}'), coalesce((select max({m[2]}) from public.{m[1]}),0)+1);")
for v in S['views'] or []: o.append(f"create view public.{v['n']} as {v['d']}")
for t in S['tables']:
    for g in t['trg'] or []: o.append(g+';')
o.append("set session_replication_role=origin;")
open(sys.argv[3],'w').write("\n".join(o))
