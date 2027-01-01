import { useEffect, useRef, useState } from 'react';
import { keyPlayKeys, momentOf, optionOf, isKickKey } from '../lib/keyPlays.js';
import { defMomentOf, defPlayKeys } from '../lib/keyPlaysDefense.js';
import { isCoachMoment, isDefenseMoment } from '../lib/keyWhen.js';
import { keyPlayState, keyPlayOpen, keyPlayClose } from '../data/keyPlayCalls.js';
import { PLAY_CLOCK } from '../lib/simClock.js';
import { DEAD, GRACE, HELD_AT, TIME_UP, DEF_UP, DEF_SECS, waitClock, snapPlan } from '../lib/keyClock.js';

const secs = (t0) => (performance.now() - t0) / 1000, OPEN = new Set(['open', 'wait', 'going', 'next']), CHOSEN = 1200;   // CHOSEN: how long "Key play chosen" stays up before the defense's comes in (ms)

// The broadcast side of a key play. When a snap should go to a player coach (keyWhen decides the moment, the server says if he can be asked), the huddle holds while he picks. The offense goes
// first and has the whole play clock: his call becomes a live input and the game plays on from it, and at 0 it's a delay of game. Then, if it's one for the defense too (and they're really
// running a play), the play clock stops and the other coach gets 25 seconds. If he runs out of time the bot picks the coverage. The defense can also get one the offense didn't.
// gameId: a real game (null for a sample one). T0: seconds to the snap after a normal huddle. onQuick(i): they have to hurry out of the huddle for play i. ready: this play is on screen, before
// the snap. Nobody can skip one: lock is true from the moment it's on screen until the calls are in, and stop(from, to) says how far a skip may really go.
// Returns { on, hold, lock, stop, snapIn, faces(beat), info, who, refresh, held }.
export default function useKeyPlay({ gameId, game, i, ready, teams, onInput, T0, onQuick }) {
  const [kp, setKp] = useState(null), [who, setWho] = useState(null), seen = useRef(new Set()), seenD = useRef(new Set()), onD = useRef(false), live = useRef({});
  const play = game.plays[i], inputs = game.inputs || [], cur = kp?.i === i ? kp : null, front = useRef(i); front.current = Math.max(front.current, i);   // front: the furthest play shown. What's already been seen never changes
  const called = (n, kinds) => inputs.some((x) => kinds.includes(x.kind) && x.n === n), asks = (side) => !!who?.[teams[side].id]?.ask;
  const dueO = (n) => {   // does play n go to the offense's coach, and hasn't yet?
    const p = game.plays[n]; if (!p || n < front.current || seen.current.has(p.n) || (gameId && !who) || called(p.n, ['call', 'delay'])) return false;   // the last one: a resumed game, he already called it
    return asks(p.off) && isCoachMoment(p) && !game.plays[n - 1]?.coachDelay;
  };
  const dueD = (n) => {   // and to the defense's? (onD: the database knows about them.) Only when the offense is really running a play
    const p = game.plays[n]; if (!onD.current || !p || n < front.current || seenD.current.has(p.n) || (gameId && !who) || called(p.n, ['def', 'delay']) || !p.def) return false;
    return ['run', 'pass'].includes(p.call?.type) && asks(p.def) && isDefenseMoment(p);
  };
  const due = (n) => dueO(n) || dueD(n), lock = OPEN.has(cur?.status) || due(i);   // going: he called it, and it's being saved. next: on to the defense, or to the snap
  live.current = { onInput, cur, lock, due, i, T0 };
  const refresh = () => (gameId ? keyPlayState(gameId).then((d) => { onD.current = !!d.defense; setWho(d.teams); }).catch(() => null) : null);
  useEffect(() => { if (!gameId) return undefined; refresh(); const t = setInterval(refresh, 8000); return () => clearInterval(t); }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps
  const edit = (k, fn) => setKp((x) => (x?.id === k.id ? { ...x, ...fn(x) } : x));

  const snap = (k, left, o) => {   // every call is in: how they get to the line with what's on the play clock. left: null when it never ran (only the defense had one)
    const plan = left == null ? null : snapPlan(left, (live.current.T0 ?? 6) - HELD_AT);
    if (plan?.how === 'quick') onQuick?.(k.i);
    edit(k, () => ({ ...o, left, plan, doneAt: performance.now() }));
  };
  const settle = async (k, input, status, name) => {   // the call is in (or the clock ran out): the game plays on from here
    if (live.current.cur?.id !== k.id || k.closing) return;
    k.closing = true;
    if (status !== 'delay') edit(k, () => ({ status: 'going', name }));   // the banner turns green right away
    const ok = !input || await live.current.onInput?.(input);
    if (gameId) await keyPlayClose(gameId);
    if (k.def) { snap(k, k.base ? k.base.left : null, { status: ok === false ? 'bot' : status, name }); if (status === 'late') refresh(); return; }
    if (status === 'delay') { edit(k, () => ({ status, name, left: 0, plan: snapPlan(0, 6), doneAt: performance.now() })); return; }
    edit(k, () => ({ status: 'next', end: ok === false ? 'bot' : status, name, wants: !!input && ok !== false, goneAt: performance.now() }));
  };
  const take = (k, key) => {   // 'bot': he let the bot call it
    const bot = key === 'bot', say = bot ? null : optionOf(key, k.moment)?.name;
    return settle(k, k.def ? (bot ? null : { kind: 'def', n: k.n, side: k.side, play: key, by: 'coach' }) : { kind: 'call', n: k.n, side: k.side, play: key, by: 'coach' }, bot ? 'bot' : 'called', say);
  };
  const askDefense = async (p, base) => {   // base: where the offense's key play left the clocks, when there was one
    seenD.current.add(p.n); const moment = defMomentOf(p), k = { id: `${p.n}d`, n: p.n, i, def: true, side: p.def, team: teams[p.def].id, moment, options: defPlayKeys(moment), status: 'wait', base };
    if (!base) setKp({ ...k, status: 'open', at: performance.now() });   // the huddle holds while it's on its way
    try { await keyPlayOpen(gameId, k, DEAD + DEF_SECS + GRACE); k.at = performance.now(); setKp((x) => (x && x.i !== k.i ? x : k)); return true; } catch { if (!base) setKp((x) => (x?.id === k.id ? null : x)); return false; }
  };

  useEffect(() => {   // does this snap go to a coach?
    if (!ready || !play || (gameId && !who) || cur) return;
    if (dueO(i)) {
      seen.current.add(play.n); const defNext = onD.current && asks(play.def) && play.before.down < 4 && isDefenseMoment(play), m = momentOf(play), options = keyPlayKeys(m);
      const moment = defNext && !options.some(isKickKey) ? { ...m, defNext: true } : m, k = { id: `${play.n}o`, n: play.n, i, side: play.off, team: teams[play.off].id, moment, options, status: 'wait', at: performance.now() };   // defNext: for sure, whatever he picks
      setKp(k); keyPlayOpen(gameId, k, DEAD + PLAY_CLOCK + GRACE).then(() => { k.at = performance.now(); edit(k, (x) => (x.status === 'wait' ? { at: k.at } : {})); }).catch(() => settle(k, null, 'bot')); return;
    }
    seen.current.add(play.n); if (dueD(i)) askDefense(play, null).then((ok) => { if (!ok) refresh(); });
  }, [ready, play?.n, !!who, lock, !!cur]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {   // the offense's call is in the game now: the defense's turn, or straight to the snap
    if (cur?.status !== 'next' || (cur.wants && !called(cur.n, ['call']))) return undefined;
    const k = cur, p = game.plays[k.i]; if (p?.n !== k.n || !dueD(k.i)) { snap(k, waitClock(secs(k.at)), { status: k.end }); return undefined; }
    const left = waitClock(secs(k.at)), base = { left, c0: k.c0, held: secs(k.at) };   // the play clock stops right here
    edit(k, () => ({ stopped: left })); const t = setTimeout(() => askDefense(p, base).then((ok) => { if (!ok) snap(k, left, { status: k.end }); }), Math.max(0, CHOSEN - (performance.now() - k.goneAt))); return () => clearTimeout(t);
  }, [cur?.id, cur?.status, game]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {   // while he's picking: look for the call, and run the clock
    if (cur?.status !== 'wait') return undefined;
    const k = cur, limit = k.def ? DEF_UP : TIME_UP; let on = true, busy = false;
    const t = setInterval(async () => {
      if (busy || k.closing) return; busy = true;
      const e = secs(k.at), over = e >= limit; let heard = false;   // over is checked before we ask, so a call that made it in time is always seen
      try { const d = await keyPlayState(gameId, k.n); heard = true; if (on && d?.pick) { take(k, d.pick); return; } } catch { /* try again */ }
      if (on && over && heard) { if (k.def) settle(k, null, 'late'); else settle(k, { kind: 'delay', n: k.n, side: k.side, by: 'coach' }, 'delay').then(refresh); }
      else if (on && e > limit + 8) settle(k, null, 'bot');   // the connection died: that's not his fault, so no flag
      busy = false;
    }, 300);
    return () => { on = false; clearInterval(t); };
  }, [cur?.id, cur?.status, cur?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { const k = live.current.cur; if (k?.status === 'wait' && gameId) keyPlayClose(gameId); }, [i, gameId]);   // skipped past it, or the game was closed

  // The play clock as it should read: it runs while the offense picks, stands still while the defense does, then goes down to the snap at the plan's speed. After a call it never reads less than 1.
  const frozen = cur?.def ? cur.base?.left : cur?.stopped, clocked = cur && (!cur.def || cur.base);
  const shown = () => (cur.status === 'delay' ? 0 : cur.doneAt ? Math.max(1, cur.left - secs(cur.doneAt) * cur.plan.rate) : frozen != null ? Math.max(1, frozen) : Math.max(cur.status === 'wait' ? 0 : 1, waitClock(secs(cur.at))));
  const left = !cur ? null : cur.def && !cur.doneAt ? Math.max(0, Math.min(DEF_SECS, Math.ceil(DEF_SECS + DEAD - secs(cur.at)))) : clocked ? Math.ceil(shown()) : null, plan = cur?.plan;
  const stop = (from, to) => { const L = live.current; for (let n = from; n < to; n++) if ((n === L.i && L.lock) || L.due(n)) return n; return to; };
  return { on: !!cur && cur.status !== 'open', hold: lock, lock, stop, held: cur ? (cur.base?.held || 0) + (cur.doneAt != null ? (cur.doneAt - cur.at) / 1000 : secs(cur.at)) : 0, who, refresh,
    snapIn: plan?.how === 'cut' && cur.status !== 'delay' ? plan.secs : null,   // next to no time left: cut straight to the line and snap it in this many seconds
    faces: (beat, before, T0) => {   // the scorebug's clocks while he picks: the real play clock, and the game clock running down to the snap
      if (!clocked || beat.post || beat.phase !== 'live') return beat;   // only the defense had one: both clocks just stand still
      if ((beat.t ?? 0) >= T0) return cur.snapAt == null ? beat : { ...beat, playClock: cur.snapAt };   // it stops where it was when the ball was snapped
      const pc = Math.ceil(shown()), e = (cur.def ? DEAD : Math.min(DEAD, secs(cur.at))) + PLAY_CLOCK - pc;   // the game clock loses exactly what the play clock does
      cur.snapAt = pc; return { ...beat, playClock: pc, clock: beat.clock == null ? beat.clock : Math.max(before, Math.min(beat.clock, (cur.c0 ??= cur.base?.c0 ?? beat.clock) - (beat.running ? e : 0))) };
    },
    info: cur && cur.status !== 'open' && { id: cur.id, n: cur.n, side: cur.side, team: cur.team, moment: cur.moment, status: cur.status === 'next' ? 'going' : cur.status, name: cur.name || null, left, def: !!cur.def, defNext: !!cur.moment.defNext } };
}
