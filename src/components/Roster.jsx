import React, { useState } from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import Switch from './Switch.jsx';
import FieldLineup from './FieldLineup.jsx';
import ReturnerPick from './ReturnerPick.jsx';
import MoodTag from './MoodTag.jsx';
import MedicalCross from './MedicalCross.jsx';
import { OFFENSE, DEFENSE, SPECIAL, POSITION_NAMES } from '../data/positions.js';
import { useInjuries, returnText } from '../data/injuries.js';
import { useHoldouts } from '../data/holdouts.js';
import { useReturner } from '../data/specialists.js';
import { potentialLeft } from '../lib/potentialLeft.js';

// The roster, one side of the ball at a time: the starters on the field, then the depth chart (a group per position, best starter
// on top, backups under him) with each player's age and mood. Insiders also see potential. Injured players say so, and holdouts sit at the bottom. Special teams
// is the kicker and the returner (canPick: the coach can choose him).
const best = (a, b) => b.stars - a.stars || (a.slot || 0) - (b.slot || 0) || (a.age || 0) - (b.age || 0);
const SIDES = { offense: ['Offense', OFFENSE], defense: ['Defense', DEFENSE], special: ['Special teams', SPECIAL] };

function Row({ p, team, onOpen, insider, backup, hurt, held }) {
  const pot = insider ? insider[p.id] : null;
  return (
    <button type="button" className={`dch-row${backup ? ' backup' : ''}`} onClick={() => onOpen(p)}>
      <Headshot player={p} team={team} size={64} />
      <span className="dch-who"><b>{p.name}</b><small><span className="dch-age">{p.age ?? '-'},<MoodTag mood={p.mood} size={18} iconOnly /></span>{held && <em className="bad">Holding out</em>}{hurt && <em className="bad" title={hurt.label}><MedicalCross /> {returnText(hurt)}</em>}</small></span>
      <span className="dch-stars"><StarRating value={p.stars} peak={p.peakStars} />{potentialLeft(p, pot) && <small>Potential <StarRating value={pot} /></small>}</span>
    </button>
  );
}

export default function Roster({ players, team, onOpen, insider, vacancies = [], canPick = false }) {
  const hurt = useInjuries(), held = useHoldouts(), [side, setSide] = useState('offense'), [backups, setBackups] = useState(false), ret = useReturner(team, players), [, positions] = SIDES[side];
  const count = (k) => players.filter((p) => SIDES[k][1].includes(p.position)).length, depth = side !== 'special';
  return (
    <section className="lineup">
      <header><Switch label="Side of the ball" value={side} onChange={setSide} options={Object.entries(SIDES).map(([k, [label]]) => [k, label, k === 'special' ? null : count(k)])} />
        {depth && <button type="button" className="mt-link" onClick={() => setBackups(!backups)}>{backups ? 'Starters only' : 'Show backups'}</button>}</header>
      {depth && <FieldLineup key={side} side={side} players={players} team={team} onOpen={onOpen} hurt={hurt} />}
      <div className={`dch ${side}`}>
        {positions.map((pos) => {
          const list = players.filter((p) => p.position === pos && !held[p.id]).sort(best), first = list.filter((p) => p.depth === 'starter'), rest = list.filter((p) => p.depth !== 'starter'), out = players.filter((p) => p.position === pos && held[p.id]), open = vacancies.filter((v) => v.position === pos).length;
          return (
            <div key={pos} className="dch-pos">
              <h3>{POSITION_NAMES[pos]}{!backups && depth && rest.length > 0 && <small>{rest.length} behind {first.length > 1 ? 'them' : 'him'}</small>}</h3>
              {first.map((p) => <Row key={p.id} p={p} team={team} onOpen={onOpen} insider={insider} hurt={hurt[p.id]} />)}
              {(backups || !depth) && rest.map((p) => <Row key={p.id} p={p} team={team} onOpen={onOpen} insider={insider} hurt={hurt[p.id]} backup />)}
              {out.map((p) => <Row key={p.id} p={p} team={team} onOpen={onOpen} insider={insider} hurt={hurt[p.id]} held backup />)}
              {(open > 0 || !first.length) && <p className="mt-none">{pos === 'K' ? 'No kicker. Sign one in free agency.' : `${Math.max(1, open)} open spot${open > 1 ? 's' : ''}`}</p>}
            </div>
          );
        })}
        {!depth && ret && <ReturnerPick team={team} ret={ret} canPick={canPick} />}
      </div>
    </section>
  );
}
