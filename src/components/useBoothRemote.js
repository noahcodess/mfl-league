import { useEffect, useRef, useState } from 'react';
import { boothChannel, cardKindFor } from '../lib/boothLink.js';
import { cardLines } from '../lib/broadcastGfx.js';
import { tally } from '../lib/simStats.js';
import { tips, nextTip } from '../lib/boothTips.js';
import { steady } from '../lib/steadyTimer.js';
import { keepAwake } from '../lib/keepAwake.js';
import { boothAir, RELAY } from '../data/boothRelay.js';

// The broadcast side of the Broadcast Booth: sends the booth what's happening (5 times a second in the same browser, about 3 times a second
// through the server when a booth is open somewhere else, plus the box score when a play ends) and carries out its commands. Returns what the broadcast needs to honour: graphics the commissioner denied, a
// stat card he put up, and whether he's holding the snap (the play clock). It also writes his tips, from finished plays only (boothTips). It runs on a
// timer browsers don't slow down, so covering this window up never cuts the booth off.
// game, i: the game and the play on screen. read(): a snapshot of the broadcast right now. act: { setPaused, setSpeed,
// go(play), jumpTo(kind), onInput(input), sound(on), angle('wide' or 'field'), zoom(1 in, -1 out), keyRefresh() }. people: id -> player. sideOf: id -> side. facts: { teams, lineups, season } for the tips.
export default function useBoothRemote({ gameId, game, i, read, act, people, sideOf, facts }) {
  const [denied, setDenied] = useState(() => new Set()), [manual, setManual] = useState(null), [hold, setHold] = useState(false);
  const sender = useRef(null), live = useRef({}), tip = useRef(null); live.current = { read, act, game, i, people, sideOf, facts, denied, manual, hold };
  useEffect(() => {
    if (gameId == null) return undefined; const c = boothChannel(), id = String(gameId), post = (m) => c?.postMessage({ ...m, game: id }), men = () => Object.values(live.current.people).map((p) => ({ id: p.id, name: p.name, pos: p.pos, number: p.number, side: live.current.sideOf[p.id] }));
    const handle = (m) => {
      const L = live.current;
      if (m?.type === 'hello') { post({ type: 'roster', people: men() }); sendStats(); return; }
      if (m?.type !== 'cmd') return;
      const a = L.act;
      if (m.cmd === 'pause') a.setPaused(true); else if (m.cmd === 'play') a.setPaused(false);
      else if (m.cmd === 'speed') a.setSpeed(m.v);
      else if (m.cmd === 'next') a.go(L.i + 1);
      else if (m.cmd === 'back') a.go(L.i - 1);
      else if (m.cmd === 'jump') a.jumpTo(m.v);
      else if (m.cmd === 'deny') setDenied((d) => new Set(d).add(m.v));
      else if (m.cmd === 'hold') setHold(!!m.v);
      else if (m.cmd === 'card') {
        const s = tally(L.game.plays.slice(0, L.i)).players[m.v] || {}, p = L.people[m.v];
        if (p) setManual({ id: p.id, side: L.sideOf[p.id], kind: cardKindFor(p.pos, s), lines: cardLines(cardKindFor(p.pos, s), s), until: Date.now() + (m.secs || 7) * 1000 });
      } else if (m.cmd === 'clearCard') setManual(null);
      else if (m.cmd === 'timeout') a.onInput?.(m.input);
      else if (m.cmd === 'sound') a.sound?.(!!m.v); else if (m.cmd === 'angle') a.angle?.(m.v); else if (m.cmd === 'zoom') a.zoom?.(m.v);
      else if (m.cmd === 'tip') { tip.current = tip.current && { ...tip.current, cur: null }; think(); }   // he wants another one
      else if (m.cmd === 'keyRefresh') a.keyRefresh?.();
    };
    if (c) c.onmessage = ({ data: m }) => { if (m && (m.game == null || m.game === id)) handle(m); };
    const box = () => { const L = live.current; return tally(L.game.plays.slice(0, L.i)).players; }, sendStats = () => post({ type: 'stats', players: box() });
    const now = () => { const L = live.current; return { type: 'state', game: id, ...L.read(), tips: tip.current && { cur: tip.current.cur, extra: tip.current.extra }, denied: [...L.denied], manual: L.manual && L.manual.until > Date.now() ? L.manual : null, hold: L.hold }; };
    const say = () => { try { post(now()); } catch { /* the next one goes through */ } };
    let seen = null, busy = false, next = 0, boxed = null, far = false, off = !RELAY;   // the long line. boxed: the play the booth out there has the box score of
    const relay = async () => {
      if (off || busy || Date.now() < next) return; busy = true;
      try {
        const L = live.current, key = `${L.i}/${L.game.plays.length}`, extra = far && boxed !== key ? { people: men(), players: box() } : null, r = await boothAir(id, now(), extra, seen);
        if (extra) boxed = key; if (!r.extra) boxed = null; seen = r.n; for (const x of r.cmds || []) { handle({ ...x.c, type: 'cmd' }); await new Promise((ok) => { setTimeout(ok, 40); }); } far = r.desk != null && r.desk < 10; next = Date.now() + (far ? 300 : 2500);
      } catch (e) { next = Date.now() + 5000; if (/not allowed/.test(e.message)) off = true; }   // not the commissioner: no booth out there for him
      busy = false;
    };
    const stop = steady(say, 200), stopRelay = steady(relay, 100), sleep = keepAwake(), bye = () => { post({ type: 'bye' }); if (!off) boothAir(id, null).catch(() => null); }; window.addEventListener('pagehide', bye); say();
    post({ type: 'roster', people: men() }); sender.current = sendStats;
    return () => { stop(); stopRelay(); sleep(); window.removeEventListener('pagehide', bye); bye(); off = true; c?.close(); sender.current = null; };
  }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps
  const think = () => { const L = live.current, done = L.game.plays.slice(0, L.i); tip.current = nextTip(tip.current, L.i, tips(done, { ...L.facts, people: L.people, sideOf: L.sideOf, before: L.game.plays[L.i]?.before })); };
  useEffect(() => { sender.current?.(); if (gameId) try { think(); } catch (e) { if (import.meta.env.DEV) console.error(e); } }, [i, game]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!manual) return undefined; const t = setTimeout(() => setManual(null), Math.max(0, manual.until - Date.now())); return () => clearTimeout(t); }, [manual]);
  return { denied, manual: manual && manual.until > Date.now() ? manual : null, hold };
}
