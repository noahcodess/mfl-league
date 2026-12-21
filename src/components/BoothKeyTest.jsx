import React, { useState } from 'react';
import { getTeam } from '../data/teams.js';

// Broadcast Booth → Key play tester (test mode only): run a key play whenever you want. Pick the team, who calls it (you, right
// here, or the coach on his own screen) and the situation, then it happens on the next snap. A game touched by it isn't saved.
const SITS = [
  ['The next snap, as it is', null], ['3rd & 2 at midfield', { down: 3, togo: 2, ballOn: 50 }], ['3rd & 9, their 42', { down: 3, togo: 9, ballOn: 58 }], ['4th & 1, own 45', { down: 4, togo: 1, ballOn: 45 }],
  ['4th & 5, their 33 (kick or go)', { down: 4, togo: 5, ballOn: 67 }], ['4th & 8, a 69-yard field goal', { down: 4, togo: 8, ballOn: 48 }], ['4th & 40', { down: 4, togo: 40, ballOn: 30 }], ['3rd & Goal, the 4', { down: 3, togo: 4, ballOn: 96 }],
  ['Down 5, 4th quarter, 0:12, their 25', { down: 3, togo: 10, ballOn: 75, quarter: 4, secs: 12, lead: -5 }], ['Down 6, last play, their 48', { down: 2, togo: 10, ballOn: 52, quarter: 4, secs: 5, lead: -6 }], ['Up 3, 1:40 left, 3rd & 4', { down: 3, togo: 4, ballOn: 55, quarter: 4, secs: 100, lead: 3 }],
];
export default function BoothKeyTest({ s, ids, send, real }) {
  const [side, setSide] = useState('home'), [ask, setAsk] = useState('me'), [pick, setPick] = useState(0), [own, setOwn] = useState(null), [sent, setSent] = useState(false);
  const human = !!s?.who?.[ids[side]]?.human, sit = own || SITS[pick][1], num = (k) => (e) => setOwn({ ...own, [k]: Number(e.target.value) || 0 });
  const go = () => { send('test', null, { input: { kind: 'sit', side, ask, ...(sit || {}) } }); setSent(true); setTimeout(() => setSent(false), 5000); };
  return (
    <section className="booth-card booth-ktest">
      <h3>🧪 Key play tester</h3>
      <div className="booth-row"><span>Team with the ball</span><div className="seg">{['away', 'home'].map((k) => <button key={k} className={side === k ? 'on' : ''} disabled={!sit} onClick={() => setSide(k)}>{getTeam(ids[k])?.code}</button>)}</div></div>
      <div className="booth-row"><span>Who picks</span><div className="seg"><button className={ask === 'me' ? 'on' : ''} onClick={() => setAsk('me')}>Me, in this window</button><button className={ask === 'coach' ? 'on' : ''} disabled={!real || !human} title={human ? '' : 'Only a team with a player coach'} onClick={() => setAsk('coach')}>The coach, on his site</button></div></div>
      <div className="booth-row"><span>Situation</span>
        <select value={own ? 'own' : pick} onChange={(e) => (e.target.value === 'own' ? setOwn({ down: 4, togo: 3, ballOn: 60, quarter: 4, secs: 120, lead: -3 }) : (setOwn(null), setPick(Number(e.target.value))))}>{SITS.map(([label], i) => <option key={label} value={i}>{label}</option>)}<option value="own">Set my own</option></select></div>
      {own && <div className="booth-row bkt-own">
        <label>Down <input type="number" min="1" max="4" value={own.down} onChange={num('down')} /></label><label>To go <input type="number" min="1" max="60" value={own.togo} onChange={num('togo')} /></label>
        <label title="Yards from their own goal line: 25 is their own 25, 75 is the other team's 25">Yard line (1-99) <input type="number" min="1" max="99" value={own.ballOn} onChange={num('ballOn')} /></label>
        <label>Quarter <input type="number" min="1" max="4" value={own.quarter} onChange={num('quarter')} /></label><label>Seconds left <input type="number" min="1" max="360" value={own.secs} onChange={num('secs')} /></label><label>Lead <input type="number" min="-30" max="30" value={own.lead} onChange={num('lead')} /></label>
      </div>}
      <button className="btn" disabled={!s?.play || s?.key?.status === 'wait'} onClick={go}>▶ Run a key play on the next snap</button>
      <p className="dim booth-note">{sent ? '✅ Set. It comes up on the next snap.' : 'Games touched by the tester are never saved.'}</p>
    </section>
  );
}
