import { useEffect, useRef, useState } from 'react';
import { boothChannel } from '../lib/boothLink.js';
import { steady } from '../lib/steadyTimer.js';
import { keepAwake } from '../lib/keepAwake.js';

// The booth side of the line to the broadcast: the latest snapshot, the roster and the box score, and send(cmd, v, extra) for commands. Once it's linked it never
// drops the game because a message is late: it keeps the last picture and says so (link: 'on' | 'late'), and it's back the moment the broadcast speaks.
// Only the broadcast closing (it says 'bye') or 45 silent seconds puts it back to waiting (link: 'off').
const LATE = 6000, GONE = 45000;
export default function useBoothFeed(gameId) {
  const [state, setState] = useState(null), [roster, setRoster] = useState([]), [stats, setStats] = useState({}), [link, setLink] = useState('off');
  const ch = useRef(null), seen = useRef(0);
  useEffect(() => {
    const c = boothChannel(gameId); ch.current = c; if (!c) return undefined;
    const here = () => { seen.current = Date.now(); setLink('on'); };
    c.onmessage = ({ data: m }) => {
      if (m?.type === 'state') { setState(m); here(); }
      else if (m?.type === 'roster') setRoster(m.people || []);
      else if (m?.type === 'stats') setStats(m.players || {});
      else if (m?.type === 'bye') { setState(null); setLink('off'); }
    };
    const hello = () => c.postMessage({ type: 'hello' }), sleep = keepAwake(); hello();
    const stop = steady(() => {
      const quiet = Date.now() - seen.current; if (!seen.current || quiet > 2000) hello();   // not open yet, or gone quiet: keep knocking
      if (seen.current && quiet > GONE) { setState(null); setLink('off'); } else if (seen.current && quiet > LATE) setLink((l) => (l === 'on' ? 'late' : l));
    }, 1000);
    return () => { stop(); sleep(); c.close(); };
  }, [gameId]);
  const send = (cmd, v, extra = {}) => ch.current?.postMessage({ type: 'cmd', cmd, v, ...extra });
  return { state, roster, stats, link, send, supported: typeof BroadcastChannel !== 'undefined' };
}
