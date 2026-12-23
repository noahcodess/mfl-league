import { execFileSync } from 'node:child_process';
const L='/home/claude/mfl-league/src/lib/';
const { playGame } = await import(L+'simGame.js'), { buildLineup } = await import(L+'simLineup.js'), { buildKickTeams, returnerFit, RETURNERS } = await import(L+'simKickTeams.js');
const q=(s)=>execFileSync('psql',['-h','/tmp/pg','-U','postgres','ret','-qAt','-c',s],{maxBuffer:1e9}).toString();
try{q('select lab_off()')}catch{} const d=JSON.parse(q('select lab_dump()')); const by={},at={};
d.players.forEach(p=>{(by[p.teamId]||=[]).push(p);at[p.id]={ratings:p.r,style:p.style}});
const make=(pickOf)=>Object.fromEntries(d.teams.map(t=>{const l=buildLineup(t,by[t.id],at,{}),c=by[t.id].filter(p=>RETURNERS.includes(p.position)).sort((a,b)=>returnerFit(b.r)-returnerFit(a.r));return[t.id,{...l,pickId:pickOf(c)?.id,kickTeams:buildKickTeams(l,pickOf(c)?.id),coach:d.coaches[t.id]||{}}]}));
const run=(name,pickOf,opts,N)=>{const lu=make(pickOf),ids=d.teams.map(t=>t.id);let kr=0,pr=0,bad=0,yK=0,yP=0,td=0,inj=0,kin=0,games=0;
 for(let i=0;i<N;i++){const h=ids[i%ids.length],a=ids[(i*5+3)%ids.length];if(h===a)continue;games++;const o=playGame(lu[h],lu[a],i*7919+13,opts),K=['kickoff','onside','punt','fg','xp'],hurtOff=new Set();
  for(const p of o.plays){for(const e of p.events||[]){if(e.type==='ret'||e.kind==='ret'||e.k==='ret'){const ok=[lu[h].pickId,lu[a].pickId].includes(e.by);if(!ok&&lu[h].pickId&&!hurtOff.has(e.by))bad++;if(p.kind==='kickoff'){kr++;yK+=e.yards}else if(p.kind==='punt'&&!e.fair){pr++;yP+=e.yards}}
    if((e.type||e.k||e.kind)==='injury'){inj++;hurtOff.add(e.sub);if(K.includes(p.kind))kin++}}}}
 console.log(name,{games,kickReturns:kr,kAvg:(yK/kr).toFixed(1),puntReturns:pr,pAvg:(yP/pr).toFixed(1),returnsByAnyoneElse:bad,injuries:inj,onSpecialTeams:kin})};
const N=+process.argv[2]||600;
run('auto',()=>null,{},N);run('best',c=>c[0],{},N);run('worst of 10',c=>c[9],{},N);run('switch on',c=>c[0],{kickInjuries:true},N);
const o=playGame(make(c=>c[0])[d.teams[0].id],make(c=>c[0])[d.teams[1].id],5,{});console.log(JSON.stringify(o.plays.find(p=>p.kind==='kickoff').events.slice(0,2)));
