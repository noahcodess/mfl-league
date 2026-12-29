import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import StarRating from './StarRating.jsx';
import GradeStamp from './GradeStamp.jsx';
import { getTeam } from '../data/teams.js';
import { POSITION_NAMES } from '../data/positions.js';
import { drafteeUrl } from '../lib/drafteeSprite.js';
import { clockText } from '../lib/draftClock.js';
import { whenText } from '../data/schedule.js';

const two = (n) => String(n).padStart(2, '0');
const till = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h ${two(m)}m` : h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };

// The biggest letters a name can have on two lines of a space `room` wide (both in hundredths of the stage), so nothing after it gets pushed off the wall.
const fit = (name, room, max) => {
  const w = String(name).split(' '), len = (a) => a.join(' ').length, widest = Math.min(...w.map((_, i) => Math.max(len(w.slice(0, i)), len(w.slice(i)))));
  return { fontSize: `${Math.min(max, room / (widest * 0.6)).toFixed(2)}cqw`, lineHeight: 1.05 };
};

// What the stage's LED wall says: the countdown before the draft, who's on the clock with the time left, "the pick is in", the 3-2-1 before a reveal,
// the pick himself, and "draft complete". reveal: { pick, landed, onWall (he's shown up here instead of walking out) } while one is on. DraftStage puts it on the wall.
export default function DraftLed({ info, season, draftAt, now, reveal }) {
  if (reveal) {
    const { pick, landed } = reveal, t = getTeam(pick.team_id) || { name: pick.team_id };
    if (landed && reveal.onWall) {
      const p = pick.player || {};
      return (
        <div className="dled him" key="him">
          <span className="dled-him"><img src={drafteeUrl(p, t, 'hold', { cap: true, number: p.number })} alt="" /></span>
          <div>
            <p className="dled-tm"><TeamBadge team={t} size="md" />Round {pick.round}, pick {pick.slot}</p>
            <h2 style={fit(p.name || '', 27, 3.6)}>{p.name}</h2>
            <p>{[POSITION_NAMES[p.position] || p.position, p.college].filter(Boolean).join(' · ')}</p>
            <p className="dled-rate"><StarRating value={p.stars} />{pick.grade && <GradeStamp grade={pick.grade} />}</p>
          </div>
        </div>
      );
    }
    return landed ? <div className="dled got" key="got"><TeamBadge team={t} size="xl" /><p>Welcome to the</p><h2 style={fit(t.name, 40, 3.4)}>{t.name}</h2></div>
      : <div className="dled in" key="in"><h2 className="px">The pick is in</h2><TeamBadge team={t} size="xl" /><p>Round {pick.round}, pick {pick.slot}</p></div>;
  }
  if (info.countdown > 0 && info.last) {
    const t = getTeam(info.last.team_id) || { name: info.last.team_id };
    return <div className="dled count" key="count"><p>With pick {info.last.pick_no}, the <b>{t.name}</b> select</p><strong key={info.countdown}>{info.countdown}</strong></div>;
  }
  if (info.phase === 'pre') {
    const left = draftAt ? Date.parse(draftAt) - now : null;
    return <div className="dled pre" key="pre"><h2 className="px">MFL Draft</h2><p>Season {season}</p>{left > 0 ? <strong>{till(left)}</strong> : null}<p>{left == null ? 'Coming soon' : left > 0 ? whenText(draftAt) : 'Starting any minute'}</p></div>;
  }
  if (info.phase === 'done') return <div className="dled pre" key="done"><h2 className="px">That's a wrap</h2><p>{info.made} players drafted in Season {season}</p></div>;
  const slot = info.current; if (!slot) return null;
  const t = getTeam(slot.team_id) || { name: slot.team_id }, via = slot.original_team_id !== slot.team_id ? getTeam(slot.original_team_id) : null, wait = info.pickState !== 'clock';
  return (
    <div className={`dled clock${wait ? ' wait' : ''}`} key={`${slot.pick_no}${wait}`}>
      <TeamBadge team={t} size="xl" />
      <div>
        <p>{info.phase === 'paused' ? 'Paused' : wait ? 'The pick is in' : info.reveal ? 'Up next' : 'On the clock'}</p>
        <h2 style={fit(t.name, 26, 3.3)}>{t.name}</h2>
        <p>Round {slot.round}, pick {slot.slot}{via ? `, from ${via.code || via.name}` : ''}</p>
      </div>
      {!wait && <strong className={info.phase !== 'paused' && info.left <= 10 ? 'red' : info.left <= 30 ? 'gold' : ''}>{clockText(info.left)}</strong>}
    </div>
  );
}
