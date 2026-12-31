// The defensive coordinator: picks a front and coverage for every snap AFTER seeing the offense line up. It starts from
// his scheme (its favorite calls, never more than about half the snaps), then reads what's in front of him:
//  - the formation: heavy sets (Jumbo, H-Back, Tight) get a loaded box, spread sets (Empty, Trips, Bunch) get the Spread
//    front, stacked receivers (Bunch, Trips, Twins) get a little more zone so they can't rub his corners off,
//    a running quarterback in the Pistol or Shotgun gets a robber spying him;
//  - his scouting report: what this offense has run out of this formation, and on this kind of down, today;
//  - the moment: down and distance, field zone, two-minute drill, a lead to protect.
// He also keeps the offense guessing: the same coverage three times in a row gets rare.
import { DEF_CALLS } from './playbookDefense.js';
import { readOffense, schemePull, soften, working } from './coachPlan.js';
import { hurting, threat } from './coachEyes.js';

const secondsLeft = (s) => (s.ot ? 0 : (4 - s.quarter) * s.qlen + s.clock);
const ZONE_SHARE = { lockdown_man: 0.1, blitz: 0.11, balanced: 0.19, cover3: 0.32, cover2: 0.32, bend: 0.32 };   // how much of his calls are zone on a normal down
const STACKED = ['gun_bunch', 'gun_trips', 'twins'];

// call: the offense's play (only its formation is visible to the defense).
export function defenseCall(G, call = {}) {
  const { R, s } = G, side = G.defSide, plan = G.teams[side].plan || { def: 'balanced', sharp: 1, report: { sig: { def: 0, dn: 0 }, oppOff: {}, oppForm: {} } };
  const offLead = s.score[s.poss] - s.score[side], t = secondsLeft(s), toGoal = 100 - s.ballOn, late = s.quarter === 4 && !s.ot;
  const mem = (G.defMem ||= { home: [], away: [] })[side], look = call.look || 'base', form = call.form;
  // protecting a late lead against a long field: prevent
  const kickBeats = offLead >= -3 && toGoal <= 62;   // a field goal is enough and they're nearly in range: giving up 12 yards at a time is how you lose this one
  if (late && offLead < 0 && offLead >= -16 && !kickBeats && (t < 100 || (offLead >= -8 && t < 140)) && toGoal > 30) return pack(DEF_CALLS.find((c) => c.prevent));   // a one-score lead goes soft a little sooner (the prevent that lets teams tie it)
  const passLean = readOffense(plan, s, form), longDown = s.toGo >= 8 && s.down >= 2, shortDown = s.toGo <= 2, goal = toGoal <= 4;
  const hurry = (s.quarter === 2 && s.clock < 90) || (late && offLead < 0 && t < 180);
  const qbRuns = (form === 'pistol' || form === 'shotgun' || form === 'gun_wing') && (G.O.QB.r.speed ?? 50) >= 78;
  const sig = plan.report.sig, sigShare = sig.dn ? sig.def / sig.dn : 0, pull = schemePull(G);
  const hurt = hurting(G.teams[s.poss].plan || plan, working), get = plan.report.myBlitz || { n: 0, home: 0 }, heat = get.n >= 3 ? Math.max(0.75, Math.min(1.35, 1 + (get.home / get.n - 0.3) * 0.9)) : 1;   // what they've been beating him with, and whether his blitz is getting home
  const star = threat(G), wary = star.much * Math.min(1.2, plan.sharp);   // their best receiver: the better he is, and the more he's done today, the more help goes his way
  let total = 0;
  const scored = DEF_CALLS.filter((c) => !c.prevent).map((c) => {
    let w = 1;
    const fit = c.fit[plan.def] || 1;
    w *= sigShare > 0.4 && fit >= 1.4 ? 1 : soften(fit, pull);                     // his scheme's calls: a small boost
    w *= (c.vs?.[look] ?? 1) ** plan.sharp;                                       // line up to what the offense shows
    if (form === 'empty' && c.front === 'Spread') w *= 1.6;
    if (c.coverage === 'QB Spy') w *= qbRuns ? 2.4 : 0.25; else if (c.robber) w *= 0.8;
    if (c.coverage === 'Double Blitz' || c.coverage === 'Safety Blitz' || c.coverage === 'Corner Blitz') w *= 0.5;   // the wild ones are a change-up
    if (goal) w *= c.front === 'Goal Line' || c.front === 'Bear' ? 6 : c.box >= 0.15 ? 1.4 : 0.25;
    else if (c.front === 'Goal Line') w *= 0.02;
    if (shortDown && !goal) w *= c.box >= 0.15 ? 2 : c.box < -0.1 ? 0.4 : 1;
    if (longDown) w *= c.tags.includes('long') ? 2 : c.box > 0.1 ? 0.5 : 1;
    if (c.front === 'Bear') w *= shortDown ? 1.5 : 0.4;
    // read the offense: run-heavy out of this look and down gets more men in the box, pass-heavy gets more coverage
    const lean = (passLean - 0.55) * plan.sharp;
    w *= Math.exp((c.box >= 0.1 ? -lean : c.box <= -0.1 ? lean : 0) * 2.2);
    w *= Math.exp((c.box >= 0.1 ? hurt.run - hurt.deep : c.box <= -0.1 ? hurt.deep - hurt.run : 0) * 0.7 * plan.sharp);   // stop what's working for them, a little
    if ((c.deep || 0) < -0.3) w *= 1 + Math.max(-0.2, Math.min(0.4, hurt.deep)) * 0.8;
    if (c.blitz) w *= heat * (s.down === 3 && s.toGo >= 4 ? 1.6 : 1) * (hurry ? 0.6 : 1) * (toGoal <= 20 ? 1.3 : 1) * (look === 'heavy' ? 1.2 : 1);
    if (c.coverage === 'Cover 1 Bracket') w *= 1 + 4 * wary; else if ((c.deep || 0) < -0.3) w *= 1 + 0.9 * wary; else if ((c.deep || 0) > 0.3) w *= 1 - 0.7 * Math.min(1, wary);   // help over him, and don't leave the corner alone with him
    if (hurry && ['Cover 2 Roll', 'Cover 3 Deep', 'Cover 4', 'Cover 1 Bracket'].includes(c.coverage)) w *= 1.8;   // keep it in front late
    if (mem.slice(-2).filter((n) => n === c.coverage).length === 2) w *= 0.25;
    w = Math.max(0, w); return { c, w };
  });
  // man or zone: man most of the time for everybody, a little less for the zone schemes, on long downs and against stacked receivers
  const share = Math.max(0.05, Math.min(0.44, (ZONE_SHARE[plan.def] ?? 0.2) + (longDown ? 0.05 : 0) + (STACKED.includes(form) ? 0.05 * plan.sharp : 0) + (hurry ? 0.05 : 0) - (shortDown ? 0.08 : 0) - (goal ? 0.12 : 0) + 0.12 * wary));
  const sum = { man: 0, zone: 0 }; for (const o of scored) sum[o.c.cov] += o.w;
  for (const o of scored) { o.w *= (o.c.cov === 'zone' ? share : 1 - share) / (sum[o.c.cov] || 1); total += o.w; }
  let roll = R.r() * total, pick = scored[0].c;
  for (const o of scored) { roll -= o.w; if (roll <= 0) { pick = o.c; break; } }
  mem.push(pick.coverage); if (mem.length > 5) mem.shift();
  sig.dn += 1; if ((pick.fit[plan.def] || 1) >= 1.4) sig.def += 1;
  return { ...pack(pick), shade: star.much > 0.3 ? star.slot : null, wary };
}

const pack = (c) => ({ name: c.name, cov: c.cov, blitz: c.blitz, prevent: !!c.prevent, deep: c.deep, under: c.under, box: c.box, rush: c.rush,
  coverage: c.coverage, front: c.front, robber: !!c.robber });
