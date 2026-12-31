// What a coach has seen with his own eyes today, beyond which plays are gaining yards (coachPlan working): is his quarterback
// getting hit, which receiver is winning, and what the other offense is hurting his defense with. He only knows what a real coach
// would: the ratings on the scouting report and what has already happened in front of him. He never sees a coverage before the snap,
// who's having a good or bad day, or how a play will turn out. It's all a nudge: a few snaps never make him tear up the plan.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const raw = (p, w, floor = 50) => Object.entries(w).reduce((n, [k, x]) => n + (p?.r?.[k] ?? floor) * x, 0);
const FACES = { WR1: 'CB1', WR2: 'CB2', TE: 'SS', RB: 'LB1' };

// After a snap: rush: did they get to him (a sack counts most)? slot: who he threw to, yds: what it gained.
export function watch(plan, call, play, res) {
  const rep = plan.report; if (call.type !== 'pass') return;
  const hit = play.kind === 'sack' ? 1 : play.events.some((e) => e.type === 'pressure') ? 0.35 : 0;
  rep.fire = (rep.fire ?? 0.16) * 0.88 + hit * 0.12;                                      // the last dozen dropbacks or so, newest first
  if (play.targetSlot) { const t = ((rep.slots ||= {})[play.targetSlot] ||= { n: 0, yds: 0, all: 0 }); t.n += 1; t.yds += res.turnover ? -10 : clamp(res.gain || 0, -5, 25); t.all = (t.all || 0) + Math.max(0, res.gain || 0); }
}
// How much trouble the protection is in, 0 (fine) to 1 (he's getting killed). About two quick sacks gets it to a half.
export const underFire = (plan) => clamp(((plan?.report?.fire ?? 0.16) - 0.2) / 0.3, 0, 1);

// Which receiver he likes: the scouting report on him and the man who usually lines up over him, then how it's gone today. It could
// be zone, or the other corner: he doesn't know, so it only tilts the choice (about 1.4 times as often for a big mismatch).
export function likes(G, slot) {
  const p = G.O[slot], c = G.D[FACES[slot]], paper = raw(p, { route_running: 0.4, speed: 0.3, release: 0.15, catching: 0.15 }) - raw(c, { man_cover: 0.35, zone_cover: 0.35, speed: 0.3 });
  const t = G.teams[G.s.poss].plan?.report?.slots?.[slot], today = t ? (t.yds - 7 * t.n) / (t.n + 5) : 0;   // yards a throw over a normal 7, slow to believe
  return Math.exp(clamp(paper / 55, -0.4, 0.4) + clamp(today / 14, -0.25, 0.25));
}

// The one man a defense can't let beat it, and how much it worries about him (0 to 1): the scouting report on him against the man who covers him, then what he's done to them today.
// Every defense does this to every offense, so nobody's star is treated differently than anybody else's.
export function threat(G) {
  const seen = G.teams[G.s.poss].plan?.report?.slots || {}; let who = null, much = 0;
  for (const slot of ['WR1', 'WR2', 'TE']) {
    const p = G.O[slot], c = G.D[FACES[slot]]; if (!p || !c) continue; const t = seen[slot], fast = (p.r.speed ?? 50) - (c.r.speed ?? 50);
    const paper = clamp((raw(p, { route_running: 0.35, speed: 0.45, run_after_catch: 0.2 }) - 72) / 34, 0, 0.75) + clamp(fast / 60, -0.12, 0.25), today = t ? clamp(((t.all || 0) - 45) / 110, 0, 0.55) + clamp((t.all || 0) / (t.n + 4) / 30 - 0.35, 0, 0.3) : 0;
    const m = clamp(paper + today, 0, 1); if (m > much) { much = m; who = slot; }
  }
  return { slot: who, much };
}

// What the offense across from him has been hurting him with: { run, deep, short } around 0 (plus means it's working on him).
export function hurting(theirPlan, working) {
  const w = (f) => working(theirPlan, f) - 1;
  return { run: (w('inside') + w('outside')) / 2, deep: (w('deep') + w('medium')) / 2, short: (w('short') + w('quick')) / 2 };
}
// Halftime: both staffs change things up, so what happened in the first half counts about half as much after it.
export function halftimeTalk(plan) {
  const r = plan?.report; if (!r) return;
  for (const f of Object.values(r.fam)) { f.n *= 0.5; f.yds *= 0.5; } for (const t of Object.values(r.slots || {})) { t.n *= 0.6; t.yds *= 0.6; }
  if (r.fire != null) r.fire = 0.16 + (r.fire - 0.16) * 0.5;
}
