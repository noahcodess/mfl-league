import { useEffect, useRef, useState } from 'react';
import { boothChannel } from '../lib/boothLink.js';
import { steady } from '../lib/steadyTimer.js';
import { keepAwake } from '../lib/keepAwake.js';
import { boothDesk, RELAY } from '../data/boothRelay.js';

// The booth side of the line to the broadcast: the latest snapshot, the roster and the box score, and send(cmd, v, extra) for commands. It uses the short line when the game is in this
// same browser, and the server when it isn't, switching by itself. Once it's linked it never drops the game because a message is late: it keeps the last picture and says so
// (link: 'on' | 'late'), and it's back the moment the broadcast speaks. Only the broadcast closing or 45 silent seconds puts it back to waiting (link: 'off').
// gameId: null for whatever game is on.
const LATE = 6000, GONE = 45000;
export default function useBoothFeed(gameId) {
  const [state, setState] = useState(null), [roster, setRoster] = useState([]), [stats, setStats] = useState({}), [link, setLink] = useState('off'), line = useRef({});
  useEffect(() => {
    const c = boothChannel(), want = gameId == null ? null : String(gameId), L = line.current = { seen: 0, near: 0, game: null, queue: [], next: 0, extraN: -1, busy: false, c };
    const here = (m) => { if (L.game !== m.game) { L.game = m.game; setRoster([]); setStats({}); L.extraN = -1; } L.seen = Date.now(); setState(m); setLink('on'); };
    const gone = () => { L.seen = 0; L.near = 0; L.game = null; setState(null); setLink('off'); };
    if (c) c.onmessage = ({ data: m }) => {
      if (!m || m.type === 'cmd' || m.type === 'hello' || (want && m.game !== want) || (L.game && m.game !== L.game && m.type !== 'state')) return;
      if (m.type === 'bye') { gone(); return; } L.near = Date.now();
      if (m.type === 'state') { const first = L.game !== m.game; here(m); if (first) c.postMessage({ type: 'hello', game: m.game }); } else if (m.type === 'roster') setRoster(m.people || []); else if (m.type === 'stats') setStats(m.players || {});
    };
    const far = async () => {
      if (!RELAY || L.busy || Date.now() < L.next || Date.now() - L.near < 2500) return; L.busy = true; const cmds = L.queue.splice(0);
      try {
        const r = await boothDesk(want, cmds, L.extraN);
        if (Date.now() - L.near >= 2500) {   // still nothing on the short line
          if (r.state) { if (r.age < LATE / 1000) here(r.state); else { setState((s) => s || r.state); setLink('late'); L.seen ||= Date.now(); } if (r.extra) { L.extraN = r.extra_n; setRoster(r.extra.people || []); setStats(r.extra.players || {}); } } else if (L.seen) gone();
        }
        L.next = Date.now() + (r.state ? 300 : 1800);
      } catch { L.next = Date.now() + 2500; }
      L.busy = false;
    };
    const sleep = keepAwake(), stop = steady(() => {
      const quiet = Date.now() - L.seen; if (!L.seen || quiet > 2000) { L.beat = (L.beat || 0) + 1; if (L.beat % 10 === 1) c?.postMessage({ type: 'hello', game: want }); }   // not open yet, or gone quiet: keep knocking
      if (L.seen && quiet > GONE) gone(); else if (L.seen && quiet > LATE) setLink((l) => (l === 'on' ? 'late' : l)); far();
    }, 100);
    return () => { stop(); sleep(); c?.close(); };
  }, [gameId]);
  const send = (cmd, v, extra = {}) => { const L = line.current; if (Date.now() - L.near < 2500) L.c.postMessage({ type: 'cmd', cmd, v, ...extra, game: L.game }); else { L.queue.push({ cmd, v, ...extra }); L.next = 0; } };
  return { state, roster, stats, link, send };
}
