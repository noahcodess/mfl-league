// Everything worth talking about in a game so far, counted from the plays that are already over: drives, streaks, situations and each player's day. The
// booth's tips (boothTips) are written from it. It's only ever given finished plays, so it can't know how the next one turns out.
import { tally } from './simStats.js';

const SNAP = new Set(['run', 'pass', 'sack', 'penalty', 'kneel', 'spike']), SCORE = new Set(['td', 'fg']);
const side = () => ({ drives: [], first: { run: 0, n: 0 }, long3: [0, 0], short3: [0, 0], deep: [0, 0], explosive: 0, sacks: 0, pens: 0, penyds: 0, takeaways: 0, crowd: 0, goFor: 0, red: [0, 0], q: [0, 0, 0, 0, 0], leadSec: 0, dives: 0, drops: 0, blitz: 0, dropbacks: 0, hurried: 0 });

// plays: finished plays only. Returns { n, last, players, teams, home, away, runs, swings, ties, streak: { qb completions }, men }.
// before: the situation at the next snap.
export function gameFacts(plays, before = null) {
  const F = { n: plays.length, last: plays[plays.length - 1] || null, home: side(), away: side(), run: { side: null, pts: 0 }, swings: 0, ties: 0, hot: {}, men: {}, ...tally(plays) };
  const qlen = plays[0]?.before.clock || 360, since = (x, q, c) => Math.max(0, (Math.min(4, q) - Math.min(4, x.q0)) * qlen + x.t0 - c); let D = null, lead = 0, score = { home: 0, away: 0 }; const man = (id) => (F.men[id] ||= { thr: [], sep: [], mph: 0, air: 0, press: 0, rac: 0, dives: 0, gains: [], long3: 0 });
  const shut = (end) => { if (D) { D.end = end; F[D.side].drives.push(D); if (D.inRed) { F[D.side].red[1] += 1; if (end === 'td') F[D.side].red[0] += 1; } } D = null; };
  for (const p of plays) {
    const b = p.before, o = p.off, d = p.def, T = F[o], U = F[d], r = p.result, ev = (t) => p.events.find((e) => e.type === t), real = !p.flagged && !p.noStats;
    if (D && (D.side !== o || p.kind === 'kickoff')) shut(D.end || 'clock');
    if (SNAP.has(p.kind)) {
      D ||= { side: o, from: b.ballOn, t0: b.clock, q0: b.quarter, plays: 0, yds: 0, secs: 0, thirds: 0, inRed: false, end: null };
      if (p.kind !== 'penalty') D.plays += 1; D.secs = since(D, b.quarter, b.clock - (p.clock.seconds || 0)); D.yds = (p.ended === 'td' ? 100 : r.endOn) - D.from; if (b.ballOn >= 80 || p.ended === 'td') D.inRed = true;
      if (b.down === 3 && r.firstDown) D.thirds += 1;
    }
    const flag = ev('flag'); if (flag && flag.accepted !== false) { const s = flag.team === 'home' || flag.team === 'away' ? flag.team : o; F[s].pens += 1; F[s].penyds += flag.yards || 0; if (p.crowdHit) F.away.crowd += 1; }
    if (real && (p.kind === 'run' || p.kind === 'pass' || p.kind === 'sack')) {
      const won = r.firstDown || r.td; if (b.down === 1) { T.first.n += 1; if (p.kind === 'run' && !p.scramble) T.first.run += 1; }
      if (b.down === 3) { const k = b.toGo >= 7 ? T.long3 : b.toGo <= 2 ? T.short3 : null; if (k) { k[1] += 1; if (won) k[0] += 1; } } if (b.down === 4) T.goFor += 1;
      if (r.gain >= 20 && !r.turnover) T.explosive += 1; if (p.kind === 'sack') U.sacks += 1;
      const thr = ev('throw'), c = ev('catch'), qb = thr?.qb; if (p.kind === 'pass' || p.kind === 'sack' || p.scramble) { T.dropbacks += 1; if (ev('pressure')) T.hurried += 1; }
      if (thr && !thr.away) {
        const q = man(qb), w = man(thr.target); q.thr.push(thr.t); if (thr.air >= 20) { T.deep[1] += 1; if (c?.result === 'catch') T.deep[0] += 1; } if (c?.result === 'catch') { q.air = Math.max(q.air, thr.air); w.air = Math.max(w.air, thr.air); }
        if (c?.sep != null) w.sep.push(Math.min(8, c.sep)); if (c?.catchType === 'diving') { w.dives += 1; T.dives += 1; } if (c?.result === 'drop') T.drops += 1; if (b.down === 3 && won) w.long3 += 1;
        const h = (F.hot[qb] ||= { side: o, n: 0, miss: 0 }); if (c?.result === 'catch') { h.n += 1; h.miss = 0; } else { h.n = 0; h.miss += 1; }
      }
      const pr = p.events.filter((e) => e.type === 'pressure'); pr.forEach((e) => { if (e.by) man(e.by).press += 1; }); if (p.kind === 'run' && p.carrier) man(p.carrier).gains.push(r.gain);
    }
    const sp = ev('speed'); if (sp && real) man(sp.id).mph = Math.max(man(sp.id).mph, sp.mph);
    if (r.turnover === 'int' || r.turnover === 'fumble') U.takeaways += 1;
    if (p.ended && D) shut(p.ended); else if ((p.kind === 'punt' || p.kind === 'fg') && F[o].drives.length === 0 && !D) F[o].drives.push({ side: o, plays: 0, yds: 0, secs: 0, end: p.ended });
    const s = p.after?.score || score;   // the scoreboard
    for (const k of ['home', 'away']) { const got = s[k] - score[k]; if (got <= 0) continue; F[k].q[Math.min(4, b.quarter - 1)] += got; if (F.run.side === k) F.run.pts += got; else F.run = { side: k, pts: got }; }
    const now = Math.sign(s.home - s.away); if (now && lead && now !== lead) F.swings += 1; if (!now && (s.home + s.away) > (score.home + score.away)) F.ties += 1; if (now) { F[now > 0 ? 'home' : 'away'].leadSec += p.clock.seconds || 0; lead = now; } score = s;
  }
  if (D && before && before.quarter < 5) D.secs = since(D, before.quarter, before.clock);
  F.drive = D; F.score = score; F.mom = F.last?.after?.mom || 0; return F;
}
// How many drives in a row (the latest ones) end the way test says.
export const streak = (drives, test) => { let n = 0; for (let i = drives.length - 1; i >= 0 && test(drives[i]); i--) n += 1; return n; };
export const scored = (x) => SCORE.has(x.end);
