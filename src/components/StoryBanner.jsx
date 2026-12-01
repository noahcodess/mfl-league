import React, { useEffect, useState } from 'react';
import Headshot from './Headshot.jsx';
import PixelSprite from './PixelSprite.jsx';
import { TROPHY, STAR } from '../lib/pixelArt.js';
import { histPerson, histValue } from '../lib/historyFormat.js';

// The big side banner for a rare moment: a league record falling (pixel trophy) or a big career milestone (pixel star).
// The number counts up, gold pixel confetti falls, and it says what it beat (or that he's the first ever). Styled per
// network (bgx-<bug>), gold for the Craft Bowl.
const SCOPE = { game: 'SINGLE-GAME', season: 'SINGLE-SEASON', career: 'CAREER' }, SAID = { game: 'IN THIS GAME', season: 'THIS SEASON', career: 'IN HIS CAREER' };
const BITS = Array.from({ length: 16 }, (_, k) => ({ left: `${(k * 37) % 100}%`, d: `${(k * 0.13) % 1.4}s`, s: `${1.6 + ((k * 7) % 9) / 10}s`, c: k % 3 }));

function useCount(to, from, run) {
  const [v, setV] = useState(from);
  useEffect(() => {
    let raf, t0;
    const step = (t) => { t0 ??= t; const k = Math.min(1, (t - t0) / 1100), e = 1 - (1 - k) ** 3; setV(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(step); };
    if (run) raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, from, run]);
  return v;
}

export default function StoryBanner({ x, bug, gold, team, people, out }) {
  const rec = x.type === 'record', { player } = histPerson(x.id, people), cat = x.cat;
  const target = rec ? Number(x.value) : x.rung, n = useCount(target, rec ? Math.max(0, Number(x.prev?.v || 0) * 0.85) : target * 0.9, true);
  const shown = histValue({ v: Math.round(n) }, cat.kind === 'max' ? cat : { ...cat, fmt: 'int' });
  const was = rec && x.prev && histPerson(x.prev.p, people).player, title = rec ? (cat.kind === 'max' ? 'ALL-TIME' : SCOPE[x.scope]) : 'CAREER';
  return (
    <div className={`sg sg-banner ${rec ? 'sgb-record' : 'sgb-mile'} bgx-${bug}${gold ? ' sg-gold' : ''}${out ? ' out' : ''}`} style={{ '--tc': team?.color || '#888', '--ta': team?.accent || '#fff' }}>
      <div className="sgb-fx" aria-hidden="true">{BITS.map((b, k) => <i key={k} className={`c${b.c}`} style={{ left: b.left, animationDelay: b.d, animationDuration: b.s }} />)}</div>
      <header>
        <PixelSprite art={rec ? TROPHY : STAR} className="sgb-art" />
        <span><small>{rec ? 'NEW MFL RECORD' : 'CAREER MILESTONE'}</small><b>{rec ? `${title} ${cat.label.toUpperCase()}` : x.noun}</b></span>
      </header>
      <div className="sgb-who">
        <span className="sgb-face"><Headshot player={player} team={team} size={96} /></span>
        <span className="sgb-nm"><b>{player.name.toUpperCase()}</b><small>{team?.logo && <img src={team.logo} alt="" />}{team?.code} · {player.position || ''}</small></span>
      </div>
      <div className="sgb-num"><b>{shown}</b><small>{!rec ? 'AND COUNTING' : cat.kind === 'max' ? 'LONGEST IN MFL HISTORY' : SAID[x.scope]}</small></div>
      <footer>
        {rec && x.prev && <>OLD MARK <b>{histValue(x.prev, cat)}</b> · {x.prev.p === x.id ? 'HIS OWN' : (was?.name || '').toUpperCase()}{x.prev.s ? ` (S${x.prev.s})` : ''}</>}
        {!rec && (x.club ? `JOINS ${x.club === 1 ? '1 OTHER PLAYER' : `${x.club} OTHERS`} IN MFL HISTORY` : 'FIRST IN MFL HISTORY')}
      </footer>
    </div>
  );
}
