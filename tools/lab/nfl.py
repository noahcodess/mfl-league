import csv,collections as C,statistics as S
G=[g for g in csv.DictReader(open('/tmp/nfl/games.csv')) if g['home_score'] not in('','NA')]
fix={'OAK':'LV','SD':'LAC','STL':'LA'}
T=C.defaultdict(lambda:[0,0,0]);champ={}
for g in G:
    y=int(g['season']);h=fix.get(g['home_team'],g['home_team']);a=fix.get(g['away_team'],g['away_team']);m=int(g['home_score'])-int(g['away_score'])
    if g['game_type']=='REG':
        for t,x in((h,m),(a,-m)):
            r=T[y,t];r[0]+=1 if x>0 else .5 if x==0 else 0;r[1]+=1;r[2]+=x
    if g['game_type']=='SB': champ[y]=h if m>0 else a
ys=sorted({y for y,_ in T}); 
ys=[y for y in ys if min(T[k][1] for k in T if k[0]==y)>=16]
print('seasons',ys[0],ys[-1])
R={}
for y in ys:
    ts=sorted([t for q,t in T if q==y],key=lambda t:(-T[y,t][0]/T[y,t][1],-T[y,t][2]));n=len(ts)
    for i,t in enumerate(ts): R[y,t]=(i+.5)/n
wp=lambda y,t:T[y,t][0]/T[y,t][1]
def corr(k):
    p=[(wp(y,t),wp(y+k,t)) for y,t in R if (y+k,t) in R]; return round(S.correlation(*zip(*p)),2)
print('win% corr +1,+2,+3,+5:',[corr(k) for k in(1,2,3,5)],' sd win%',round(S.mean(S.pstdev([wp(y,t) for q,t in R if q==y]) for y in ys),3))
def stats(R,ys,teams):
    out={}
    f=lambda a,b,k=1:(lambda l:round(100*sum(l)/max(1,len(l))))([b(R[y+k,t]) for y,t in R if a(R[y,t]) and (y+k,t) in R])
    top=lambda r:r<.25;half=lambda r:r<.5;bot=lambda r:r>=.75
    out['top4th stay top4th next yr']=f(top,top);out['top4th -> bottom half next yr']=f(top,lambda r:r>=.5);out['top4th still top4th 3 yrs later']=f(top,top,3)
    out['bottom4th stay bottom4th']=f(bot,bot);out['bottom4th -> top half next yr']=f(bot,half);out['bottom4th -> top4th within 3 yrs']=(lambda l:round(100*sum(l)/max(1,len(l))))([any(R.get((y+k,t),1)<.25 for k in(1,2,3)) for y,t in R if bot(R[y,t]) and (y+3,t) in R])
    def runs(c):
        L=[]
        for t in teams:
            n=0
            for y in ys:
                if (y,t) in R and c(R[y,t]): n+=1
                elif n: L.append(n);n=0
            if n:L.append(n)
        return L
    for nm,c in(('top half',half),('top4th',top),('bottom4th',bot)):
        L=runs(c);out[nm+' runs avg/max/%>=3/%>=5']=(round(S.mean(L),1),max(L),round(100*sum(x>=3 for x in L)/len(L)),round(100*sum(x>=5 for x in L)/len(L)))
    return out
if __name__=='__main__':
    for k,v in stats(R,ys,{t for _,t in R}).items(): print(f'{k:40}',v)
    w=[len({champ[y] for y in range(a,a+12)}) for a in range(ys[0],ys[-1]-10)]; print('different champions in any 12 yrs:',min(w),'-',max(w),' avg',round(S.mean(w),1))
    w=[len({t for q,t in R if a<=q<a+12 and R[q,t]<.25})/32*100 for a in range(ys[0],ys[-1]-10)]; print('% teams in top 4th at least once in 12 yrs',round(S.mean(w)))
