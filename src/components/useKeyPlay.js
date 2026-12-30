import { useEffect, useRef, useState } from 'react';
import { isCoachMoment, keyPlayKeys, momentOf, optionOf } from '../lib/keyPlays.js';
import { keyPlayState, keyPlayOpen, keyPlayClose } from '../data/keyPlayCalls.js';
import { PLAY_CLOCK } from '../lib/simClock.js';
import { DEAD, GRACE, HELD_AT, TIME_UP, waitClock, snapPlan } from '../lib/keyClock.js';

const secs = (t0) => (performance.now() - t0) / 1000;

// The broadcast side of a key play. When a snap should go to a player coach (keyPlays decides the moment, the server says if he
// can be asked), the huddle holds while he has the whole play clock to pick. His call becomes a live input and the game plays
// on from it; at 0 it's a delay of game and the bot calls the next snap. gameId: a real game (null for a sample one).
// T0: seconds to the snap after a normal huddle. onQuick(i): they have to hurry out of the huddle for play i. ready: this play is on screen, before the snap. Nobody can skip one: lock is true from the moment it's on screen until the call is in, and
// stop(from, to) says how far a skip from one play to another may really go. Returns { on, hold, lock, stop, snapIn, faces(beat), info, who, refresh, held }.
export default function useKeyPlay({ gameId, game, i, ready, teams, onInput, T0, onQuick }) {
  const [kp, setKp] = useState(null), [who, setWho] = useState(null), seen = useRef(new Set()), live = useRef({});
  const play = game.plays[i], inputs = game.inputs || [], cur = kp?.i === i ? kp : null, front = useRef(i); front.current = Math.max(front.current, i);   // front: the furthest play shown. What's already been seen never changes
  const due = (n) => {   // does play n go to a coach, and hasn't yet?
    const p = game.plays[n]; if (!p || n < front.current || seen.current.has(p.n) || (gameId && !who) || inputs.some((x) => (x.kind === 'call' || x.kind === 'delay') && x.n === p.n)) return false;   // the last one: a resumed game, he already called it
    return !!who?.[teams[p.off].id]?.ask && isCoachMoment(p) && !game.plays[n - 1]?.coachDelay;
  };
  const lock = cur?.status === 'wait' || cur?.status === 'going' || due(i);   // going: he called it, and it's being saved
  live.current = { onInput, cur, lock, due, i, T0 };
  const refresh = () => (gameId ? keyPlayState(gameId).then((d) => setWho(d.teams)).catch(() => null) : null);
  useEffect(() => { if (!gameId) return undefined; refresh(); const t = setInterval(refresh, 8000); return () => clearInterval(t); }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps

  const settle = async (k, input, status, name) => {   // the call is in (or the clock ran out): the game plays on from here
    if (live.current.cur?.n !== k.n || k.closing) return;
    k.closing = true;
    if (status !== 'delay') setKp((x) => (x?.n === k.n ? { ...x, status: 'going', name } : x));   // the banner turns green right away
    const ok = !input || await live.current.onInput?.(input);
    if (gameId) keyPlayClose(gameId);
    const left = waitClock(secs(k.at)), plan = snapPlan(left, (live.current.T0 ?? 6) - HELD_AT);   // what's on the clock now, and how they get to the line in time
    if (status !== 'delay' && plan.how === 'quick') onQuick?.(k.i);
    setKp((x) => (x?.n === k.n ? { ...x, status: ok === false && status !== 'delay' ? 'bot' : status, name, left, plan, doneAt: performance.now() } : x));
  };
  const take = (k, key) => settle(k, { kind: 'call', n: k.n, side: k.side, play: key, by: 'coach' }, key === 'bot' ? 'bot' : 'called', key === 'bot' ? null : optionOf(key, k.moment)?.name);   // 'bot': he let the bot call it

  useEffect(() => {   // does this snap go to a coach?
    if (!ready || !play || seen.current.has(play.n) || (gameId && !who)) return;
    const d = due(i), team = teams[play.off].id;
    seen.current.add(play.n); if (!d) return;
    const moment = momentOf(play), k = { n: play.n, i, side: play.off, team, moment, options: keyPlayKeys(moment), status: 'wait', at: performance.now() };
    setKp(k); keyPlayOpen(gameId, k, DEAD + PLAY_CLOCK + GRACE).then(() => { k.at = performance.now(); setKp((x) => (x?.n === k.n && x.status === 'wait' ? { ...x, at: k.at } : x)); }).catch(() => settle(k, null, 'bot'));
  }, [ready, play?.n, !!who, lock]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {   // while he's picking: look for the call, and run the clock
    if (cur?.status !== 'wait') return undefined;
    const k = cur; let on = true, busy = false;
    const t = setInterval(async () => {
      if (busy || k.closing) return; busy = true;
      const e = secs(k.at), over = e >= TIME_UP; let heard = false;   // over is checked before we ask, so a call that made it in time is always seen
      try { const d = await keyPlayState(gameId, k.n); heard = true; if (on && d?.pick) { take(k, d.pick); return; } } catch { /* try again */ }
      if (on && over && heard) settle(k, { kind: 'delay', n: k.n, side: k.side, by: 'coach' }, 'delay').then(refresh);
      else if (on && e > TIME_UP + 8) settle(k, null, 'bot');   // the connection died: that's not his fault, so no flag
      busy = false;
    }, 300);
    return () => { on = false; clearInterval(t); };
  }, [cur?.n, cur?.status, cur?.at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { const k = live.current.cur; if (k?.status === 'wait' && gameId) keyPlayClose(gameId); }, [i, gameId]);   // skipped past it, or the game was closed

  const doneFor = cur?.doneAt ? secs(cur.doneAt) : null, plan = cur?.plan;   // the clock: while he picks, then down to the snap at the plan's speed. After a call it never reads less than 1
  const shown = () => (cur.status === 'delay' ? 0 : cur.doneAt ? Math.max(1, cur.left - secs(cur.doneAt) * plan.rate) : Math.max(cur.status === 'going' ? 1 : 0, waitClock(secs(cur.at)))), left = cur ? Math.ceil(shown()) : null;
  const stop = (from, to) => { const L = live.current; for (let n = from; n < to; n++) if ((n === L.i && L.lock) || L.due(n)) return n; return to; };
  return { on: !!cur, hold: lock, lock, stop, held: cur ? (doneFor != null ? (cur.doneAt - cur.at) / 1000 : secs(cur.at)) : 0, who, refresh,
    snapIn: plan?.how === 'cut' && cur.status !== 'delay' ? plan.secs : null,   // next to no time left: cut straight to the line and snap it in this many seconds
    faces: (beat, before, T0) => {   // the scorebug's clocks while he picks: the real play clock, and the game clock running down to the snap
      if (!cur || beat.post || beat.phase !== 'live') return beat;
      if ((beat.t ?? 0) >= T0) return cur.snapAt == null ? beat : { ...beat, playClock: cur.snapAt };   // it stops where it was when the ball was snapped
      const pc = Math.ceil(shown()), e = Math.min(DEAD, secs(cur.at)) + PLAY_CLOCK - pc;   // the game clock loses exactly what the play clock does
      cur.snapAt = pc; return { ...beat, playClock: pc, clock: beat.clock == null ? beat.clock : Math.max(before, Math.min(beat.clock, (cur.c0 ??= beat.clock) - (beat.running ? e : 0))) };
    },
    info: cur && { n: cur.n, side: cur.side, team: cur.team, moment: cur.moment, status: cur.status, name: cur.name || null, left } };
}
