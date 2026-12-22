import React, { useEffect, useRef, useState } from 'react';
import PixelCake from './PixelCake.jsx';
import Headshot from './Headshot.jsx';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';

const SLOT = [2, 1, 3, 0, 4];   // the best career gets the middle candle, then out from there
const RISE = 4600, LIGHT = 850, HOLD = 5200, BLOW = 1700, NEXT = 4200;

// The end of the show. The cake rises slowly under the last of the credits. Its candles light one at a time, and each flame sends
// up one of the five players honored tonight, the best one last and in the middle. A thank you to the whole class, the
// candles blow out, everyone drifts off, and the sun comes up on the next season (onDawn). onDone(cake element): the show flies the cake home.
export default function BirthdayFinale({ top, count, season, leaving, onDawn, onDone }) {
  const [step, setStep] = useState(0), cake = useRef(null), n = top.length, lights = Math.max(1, n);   // 0 rising, 1..lights a candle each, then thanks, blow, next, done
  const THANKS = lights + 1, OUT = lights + 2, ON = lights + 3;
  useEffect(() => {
    if (leaving) return undefined;
    if (step === ON) onDawn();   // the sun comes up on the next season
    if (step > ON) { onDone(cake.current); return undefined; }
    const wait = step === 0 ? RISE : step < THANKS ? LIGHT : step === THANKS ? HOLD : step === OUT ? BLOW : NEXT;
    const t = setTimeout(() => setStep((s) => s + 1), wait); return () => clearTimeout(t);
  }, [step, leaving]); // eslint-disable-line react-hooks/exhaustive-deps
  const up = (rank) => step >= n - rank, lit = [0, 0, 0, 0, 0].map((_, s) => { const rank = SLOT.indexOf(s); return (step < OUT && step > 0 && (n ? (rank < n ? up(rank) : step >= n) : true)) && !leaving ? 1 : 0; });
  const blown = step >= OUT && !leaving;
  return (
    <div className={`bfin${step >= THANKS ? ' thanks' : ''}${step >= OUT ? ' out' : ''}${leaving ? ' leaving' : ''}`}>
      <div className="bfin-text">
        {step >= THANKS && step < ON && <div key="ty" className="bfin-ty"><h1>{[...'Thank you'].map((c, i) => <span key={i} style={{ '--i': i }}>{c === ' ' ? '\u00a0' : c}</span>)}</h1><p>{count ? `to all ${count} player${count === 1 ? '' : 's'} of the Season ${season} retirement class` : 'for another great season'}</p></div>}
        {step >= ON && <div key="on" className="bfin-ty next"><h1>{[...`On to Season ${season}`].map((c, i) => <span key={i} style={{ '--i': i }}>{c === ' ' ? '\u00a0' : c}</span>)}</h1></div>}
      </div>
      <div className="bfin-people">
        {top.map((p, rank) => {
          const t = getTeam(p.lastTeamId), s = SLOT[rank];
          return <div key={p.id} className={`bfin-p s${s}${step > 0 && up(rank) ? ' up' : ''}`} style={{ '--tc': t?.color || '#666', '--s': s, order: s }}><span className="bfin-pic"><Headshot player={p} team={t} size={96} />{t && <TeamBadge team={t} size="sm" />}</span><b>{p.name.split(' ').slice(1).join(' ') || p.name}</b></div>;
        })}
      </div>
      <PixelCake className="bfin-cake" innerRef={cake} lit={lit} out={blown} />
      {step >= THANKS && !leaving && <div className="bfin-embers" aria-hidden="true">{Array.from({ length: 34 }, (_, k) => <i key={k} style={{ '--k': k, left: `${(k * 37) % 100}%` }} />)}</div>}
    </div>
  );
}
