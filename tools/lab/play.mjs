// plays league years on the private copy: real offseason functions, then every game with the real engine. node play.mjs db seasons
import { execFileSync } from 'node:child_process'; import { writeFileSync } from 'node:fs';
const L='/home/claude/mfl-league/src/lib/';
const { playGame } = await import(L+'simGame.js'), { buildLineup } = await import(L+'simLineup.js'), { buildKickTeams } = await import(L+'simKickTeams.js'), { makeSchedule } = await import(L+'scheduleGen.js');
const [,, db, n]=process.argv; const q=(...s)=>execFileSync('psql',['-h','/tmp/pg','-U','postgres',db,'-qAt',...s.flatMap(x=>['-c',x])],{maxBuffer:1e9,stdio:['ignore','pipe','ignore']}).toString();
const G=[];
for(let y=0;y<Number(n);y++){
  q('select lab_off()'); const d=JSON.parse(q('select lab_dump()')); const by={},at={};
  d.players.forEach(p=>{(by[p.teamId]||=[]).push(p);at[p.id]={ratings:p.r,style:p.style}});
  const lu=Object.fromEntries(d.teams.map(t=>{const l=buildLineup(t,by[t.id],at,{});return[t.id,{...l,kickTeams:buildKickTeams(l),coach:d.coaches[t.id]||{}}]}));
  const R=Object.fromEntries(d.teams.map(t=>[t.id,{t:t.id,w:0,l:0,pf:0,pa:0,po:'missed'}]));
  const game=(h,a)=>{const o=playGame(lu[h],lu[a],1+Math.floor(Math.random()*2e9),{});G.push([d.season,h,a,o.score.home,o.score.away]);return o.score};
  const sch=makeSchedule(d.teams,d.last||{});const list=Array.isArray(sch)?sch:sch.games;
  for(const g of list){const s=game(g.home,g.away);const H=R[g.home],A=R[g.away];H.pf+=s.home;H.pa+=s.away;A.pf+=s.away;A.pa+=s.home;(s.home>s.away?H:A).w++;(s.home>s.away?A:H).l++}
  const conf=[...new Set(d.teams.map(t=>t.conference))],rank=c=>d.teams.filter(t=>t.conference===c).map(t=>R[t.id]).sort((a,b)=>b.w-a.w||(b.pf-b.pa)-(a.pf-a.pa)).map(x=>x.t).slice(0,4);
  const win=(h,a)=>{const s=game(h,a);return s.home>s.away?[h,a]:[a,h]};const fin=conf.map(c=>{const s=rank(c);const [w1,l1]=win(s[0],s[3]),[w2,l2]=win(s[1],s[2]);R[l1].po=R[l2].po='divisional';const [w,l]=win(...[w1,w2].sort((a,b)=>s.indexOf(a)-s.indexOf(b)));R[l].po='conference';return w});
  const [c,r]=win(...fin);R[c].po='champion';R[r].po='craft_bowl_loss';
  q(`select lab_end('${JSON.stringify(Object.values(R))}'::jsonb)`);
}
writeFileSync(`/tmp/lab/${db}.games.json`,JSON.stringify(G));
