import { useEffect, useRef, useState } from 'react';
import { boothChannel, cardKindFor } from '../lib/boothLink.js';
import { cardLines } from '../lib/broadcastGfx.js';
import { tally } from '../lib/simStats.js';
import { tips, nextTip } from '../lib/boothTips.js';
import { steady } from '../lib/steadyTimer.js';
import { keepAwake } from '../lib/keepAwake.js';

// The broadcast side of the Broadcast Booth: sends the booth what's happening (5 times a second, plus the box score when a
// play ends) and carries out its commands. Returns what the broadcast needs to honour: graphics the commissioner denied, a
// stat card he put up, and whether he's holding the snap (the play clock). It also writes his tips, from finished plays only (boothTips). It runs on a
// timer browsers don't slow down, so covering this window up never cuts the booth off.
// game, i: the game and the play on screen. read(): a snapshot of the broadcast right now. act: { setPaused, setSpeed,
// go(play), jumpTo(kind), onInput(input), sound(on), keyRefresh() }. people: id -> player. sideOf: id -> side. facts: { teams, lineups, rec } for the tips.
export default function useBoothRemote({ gameId, game, i, read, act, people, sideOf, facts }) {
  const [denied, setDenied] = useState(() => new Set()), [manual, setManual] = useState(null), [hold, setHold] = useState(false);
  const ch = useRef(null), sender = useRef(null), live = useRef({}), tip = useRef(null); live.current = { read, act, game, i, people, sideOf, facts, denied, manual, hold };
  useEffect(() => {
    const c = boothChannel(gameId); ch.current = c; if (!c) return undefined;
    c.onmessage = ({ data: m }) => {
      const L = live.current;
      if (m?.type === 'hello') { c.postMessage({ type: 'roster', people: Object.values(L.people).map((p) => ({ id: p.id, name: p.name, pos: p.pos, number: p.number, side: L.sideOf[p.id] })) }); sendStats(); return; }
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
      else if (m.cmd === 'sound') a.sound?.(!!m.v);
      else if (m.cmd === 'tip') { tip.current = tip.current && { ...tip.current, cur: null }; think(); }   // he wants another one
      else if (m.cmd === 'keyRefresh') a.keyRefresh?.();
    };
    const sendStats = () => { const L = live.current; c.postMessage({ type: 'stats', i: L.i, players: tally(L.game.plays.slice(0, L.i)).players }); };
    const say = () => { const L = live.current; try { c.postMessage({ type: 'state', ...L.read(), tips: tip.current && { cur: tip.current.cur, extra: tip.current.extra }, denied: [...L.denied], manual: L.manual && L.manual.until > Date.now() ? L.manual : null, hold: L.hold }); } catch { /* the next one goes through */ } };
    const stop = steady(say, 200), sleep = keepAwake(), bye = () => c.postMessage({ type: 'bye' }); window.addEventListener('pagehide', bye); say();
    c.postMessage({ type: 'roster', people: Object.values(live.current.people).map((p) => ({ id: p.id, name: p.name, pos: p.pos, number: p.number, side: live.current.sideOf[p.id] })) });
    sender.current = sendStats;
    return () => { stop(); sleep(); window.removeEventListener('pagehide', bye); bye(); c.close(); ch.current = null; sender.current = null; };
  }, [gameId]); // eslint-disable-line react-hooks/exhaustive-deps
  const think = () => { const L = live.current, done = L.game.plays.slice(0, L.i); tip.current = nextTip(tip.current, L.i, tips(done, { ...L.facts, people: L.people, sideOf: L.sideOf, before: L.game.plays[L.i]?.before })); };
  useEffect(() => { sender.current?.(); if (gameId) try { think(); } catch (e) { if (import.meta.env.DEV) console.error(e); } }, [i, game]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!manual) return undefined; const t = setTimeout(() => setManual(null), Math.max(0, manual.until - Date.now())); return () => clearTimeout(t); }, [manual]);
  return { denied, manual: manual && manual.until > Date.now() ? manual : null, hold };
}
