import { useEffect, useRef, useState } from 'react';
import { isCoachMoment, keyPlayKeys, momentOf, optionOf } from '../lib/keyPlays.js';
import { keyPlayState, keyPlayOpen, keyPlayClose } from '../data/keyPlayCalls.js';
import { PLAY_CLOCK } from '../lib/simClock.js';

const DEAD = 3, SCRIMMAGE = ['run', 'pass', 'sack', 'punt', 'fg', 'penalty', 'kneel', 'spike'];   // DEAD: seconds for the key to fly in before the play clock starts
const secs = (t0) => (performance.now() - t0) / 1000;
// The tester (Broadcast Booth): the first snap from scrimmage once a set-up situation starts. ask: 'me' (the booth picks) or 'coach'.
const testOn = (inputs, plays, play) => inputs.findLast((x) => x.kind === 'sit' && plays.find((p) => p.n >= x.n && SCRIMMAGE.includes(p.kind))?.n === play.n);

// The broadcast side of a key play. When a snap should go to a player coach (keyPlays decides the moment, the server says if he
// can be asked), the huddle holds while he has the whole play clock to pick. His call becomes a live input and the game plays
// on from it; at 0 it's a delay of game and the bot calls the next snap. gameId: a real game (null for a sample or test sim).
// ready: this play is on screen, before the snap. Nobody can skip one: lock is true from the moment it's on screen until the call is in, and
// stop(from, to) says how far a skip from one play to another may really go. Returns { on, hold, lock, stop, snapIn, faces(beat), info, pick(key), who, refresh, held }.
export default function useKeyPlay({ gameId, game, i, ready, teams, onInput }) {
  const [kp, setKp] = useState(null), [who, setWho] = useState(null), seen = useRef(new Set()), live = useRef({});
  const play = game.plays[i], inputs = game.inputs || [], cur = kp?.i === i ? kp : null, front = useRef(i); front.current = Math.max(front.current, i);   // front: the furthest play shown. What's already been seen never changes
  const due = (n) => {   // does play n go to a coach, and hasn't yet? Returns the tester's set-up, or true
    const p = game.plays[n]; if (!p || n < front.current || seen.current.has(p.n) || (gameId && !who) || inputs.some((x) => (x.kind === 'call' || x.kind === 'delay') && x.n === p.n)) return null;   // the last one: a resumed game, he already called it
    return testOn(inputs, game.plays, p) || (who?.[teams[p.off].id]?.ask && isCoachMoment(p) && !game.plays[n - 1]?.coachDelay ? true : null);
  };
  const lock = cur?.status === 'wait' || !!due(i);
  live.current = { onInput, cur, lock, due, i };
  const refresh = () => (gameId ? keyPlayState(gameId).then((d) => setWho(d.teams)).catch(() => null) : null);
  useEffect(() => { if (!gameId) return undefined; refresh(); const t = setInterval(refresh, 8000); return () => clearInterval(t); }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps

  const settle = async (k, input, status, name) => {   // the call is in (or the clock ran out): the game plays on from here
    if (live.current.cur?.n !== k.n || k.closing) return;
    k.closing = true;
    const ok = !input || await live.current.onInput?.(input);
    if (gameId && k.by === 'coach') keyPlayClose(gameId);
    setKp((x) => (x?.n === k.n ? { ...x, status: ok === false ? 'bot' : status, name, doneAt: performance.now() } : x));
  };
  const take = (k, key) => (key === 'bot' ? settle(k, null, 'bot') : settle(k, { kind: 'call', n: k.n, side: k.side, play: key, by: k.by === 'me' ? 'test' : 'coach' }, 'called', optionOf(key, k.moment)?.name));

  useEffect(() => {   // does this snap go to a coach?
    if (!ready || !play || seen.current.has(play.n) || (gameId && !who)) return;
    const d = due(i), test = d?.kind ? d : null, team = teams[play.off].id;
    seen.current.add(play.n); if (!d) return;
    const moment = momentOf(play), k = { n: play.n, i, side: play.off, team, moment, options: keyPlayKeys(moment), by: test && test.ask !== 'coach' ? 'me' : 'coach', test: !!test, status: 'wait', at: performance.now() };
    if (k.by === 'me') { setKp(k); return; }
    setKp(k); keyPlayOpen(gameId, k, DEAD + PLAY_CLOCK).catch(() => settle(k, null, 'bot'));
  }, [ready, play?.n, !!who, lock]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {   // while he's picking: look for the call, and run the clock
    if (cur?.status !== 'wait') return undefined;
    const k = cur; let on = true, busy = false;
    const t = setInterval(async () => {
      if (busy || k.closing) return; busy = true;
      const over = secs(k.at) >= DEAD + PLAY_CLOCK + (k.by === 'coach' ? 1 : 0);   // a beat of grace for a pick already on its way
      try { const d = k.by === 'coach' ? await keyPlayState(gameId, k.n) : null; if (on && d?.pick) { take(k, d.pick); return; } } catch { /* try again */ }
      if (on && over) settle(k, { kind: 'delay', n: k.n, side: k.side, by: k.by === 'me' ? 'test' : 'coach' }, 'delay').then(refresh);
      busy = false;
    }, 500);
    return () => { on = false; clearInterval(t); };
  }, [cur?.n, cur?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { const k = live.current.cur; if (k?.status === 'wait' && k.by === 'coach' && gameId) keyPlayClose(gameId); }, [i, gameId]);   // skipped past it, or the game was closed

  const pcAt = (k, t) => Math.max(0, Math.min(PLAY_CLOCK, Math.ceil(PLAY_CLOCK - Math.max(0, t - DEAD)))), doneFor = cur?.doneAt ? (cur.doneAt - cur.at) / 1000 : null;
  const left = cur ? pcAt(cur, doneFor ?? secs(cur.at)) : null;
  const stop = (from, to) => { const L = live.current; for (let n = from; n < to; n++) if ((n === L.i && L.lock) || L.due(n)) return n; return to; };
  return { on: !!cur, hold: lock, lock, stop, held: cur ? doneFor ?? secs(cur.at) : 0, who, refresh,
    snapIn: cur && ['called', 'bot'].includes(cur.status) ? Math.max(0.8, left - 0.5) : null,   // seconds the play clock leaves them. A late call cuts straight to the line, so nobody runs around at double speed and the clock never waits
    faces: (beat, before, T0) => {   // the scorebug's clocks while he picks: the real play clock, and the game clock running down to the snap
      if (!cur || beat.post || beat.phase !== 'live') return beat;
      if ((beat.t ?? 0) >= T0) return cur.snapAt == null ? beat : { ...beat, playClock: cur.snapAt };   // it stops where it was when the ball was snapped
      const e = secs(cur.at), pc = cur.status === 'wait' ? left : cur.status === 'delay' ? 0 : Math.max(1, Math.min(beat.playClock ?? 24, pcAt(cur, e)));
      cur.snapAt = pc; return { ...beat, playClock: pc, clock: beat.clock == null ? beat.clock : Math.max(before, Math.min(beat.clock, (cur.c0 ??= beat.clock) - (beat.running ? e : 0))) };
    },
    info: cur && { n: cur.n, side: cur.side, team: cur.team, moment: cur.moment, options: cur.options, by: cur.by, test: cur.test, status: cur.status, name: cur.name || null, left },
    pick: (key) => { const k = live.current.cur; if (k?.status === 'wait' && k.by === 'me') take(k, key); } };
}
