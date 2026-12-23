import sys,subprocess,json,statistics as S
sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): import nfl
def q(d,s): return json.loads(subprocess.run(['psql','-h','/tmp/pg','-U','postgres',d,'-qAt','-c',f"select coalesce(json_agg(x),'[]') from ({s}) x"],capture_output=True,text=True).stdout or '[]')
dbs=sys.argv[1:]
RR={};WP={};champs=[];tops=[];ups=0;kept={};ST=[];cr=[[],[],[],[]];po=[]
for d in dbs:
    ts=[t for t in q(d,'select team_id t,season s,wins w,losses l,points_for-points_against pd,playoff po from team_seasons where season>=9')]
    ys=sorted({t['s'] for t in ts}); D={}
    for y in ys:
        L=sorted([t for t in ts if t['s']==y],key=lambda t:(-t['w'],-t['pd']))
        for i,t in enumerate(L): RR[y,d+t['t']]=(i+.5)/16; WP[y,d+t['t']]=t['w']/max(1,t['w']+t['l']); D[y,t['t']]=t['po']
    for a in ys:
        if a+11<=ys[-1]:
            champs.append(len({t['t'] for t in ts if t['po']=='champion' and a<=t['s']<a+12})); tops.append(len({t[3:] if 0 else t for (y,t) in RR if t.startswith(d) and a<=y<a+12 and RR[y,t]<.25})/16*100)
    po+=[sum(D[y,t]!='missed' and D[y-1,t]=='missed' for t in {t['t'] for t in ts})/8*100 for y in ys[1:]]
Y=sorted({y for y,_ in RR}); teams={t for _,t in RR}
def corr(W,R,k):
    p=[(W[y,t],W[y+k,t]) for y,t in R if (y+k,t) in R]; return round(S.correlation(*zip(*p)),2)
NW={k:nfl.wp(*k) for k in nfl.R}
row=lambda a,b,c:print(f'{a:42}{str(b):26}{c}')
row('','NFL 1999-2025','MFL')
row('win% corr +1 +2 +3 +5',[corr(NW,nfl.R,k) for k in(1,2,3,5)],[corr(WP,RR,k) for k in(1,2,3,5)])
row('spread of win% (sd)',.191,round(S.mean(S.pstdev([WP[y,t] for y2,t in RR if y2==y and t.startswith(d)]) for y in Y for d in dbs if any(y2==y and t.startswith(d) for y2,t in RR)),3))
a=nfl.stats(nfl.R,nfl.ys,{t for _,t in nfl.R}); b=nfl.stats(RR,Y,teams)
for k in a: row(k,a[k],b[k])
row('different champs in 12 yrs','8.8',round(S.mean(champs),1) if champs else None); row('% teams top 4th once in 12 yrs',87,round(S.mean(tops)) if tops else None); row('% playoff teams new','~49',round(S.mean(po)))
g=[]
for d in dbs:
    st={(x['s'],x['t']):x for x in q(d,"select season s,team t,st,elite,pay from lab_teams where stage='season'")}
    for s,h,aw,hs,as_ in json.load(open(f'/tmp/lab/{d}.games.json')):
        g.append((st[s,h]['st']-st[s,aw]['st'],hs>as_,hs-as_))
for lo,hi in((0,.1),(.1,.25),(.25,.5),(.5,2)):
    z=[(w if x>0 else not w) for x,w,_ in g if lo<=abs(x)<hi and x!=0]
    print(f'better team by {lo}-{hi} stars wins {100*sum(z)/max(1,len(z)):.0f}% of {len(z)}')
print('home win%',round(100*sum(w for _,w,_ in g)/len(g)))
