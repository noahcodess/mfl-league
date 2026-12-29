import React from 'react';
import { OfficeChoice } from './OfficeKit.jsx';
import { getTeam } from '../data/teams.js';
import { keyPlaySwitch } from '../data/keyPlayCalls.js';

const ago = (t) => { if (!t) return 'never on'; const m = Math.round((Date.now() - Date.parse(t)) / 60000); return m < 2 ? 'here now' : m < 60 ? `last on ${m} min ago` : m < 1440 ? `last on ${Math.round(m / 60)} h ago` : `last on ${Math.round(m / 1440)} d ago`; };
// Why a team's coach does or doesn't get key plays right now.
const why = (w) => (!w ? '' : !w.human ? 'The bot calls everything' : w.switch === 'off' ? 'You turned his key plays off' : w.ask ? 'Gets key plays' : w.off ? 'He turned key plays off for this game' : w.misses >= 2 ? 'Missed two in a row, so the bot took over' : "Not on the site, so the bot calls them");

// Broadcast Booth → Coaches: who's running each team, whether he's here, and a switch for his key plays. real: a real game (the switch needs one).
export default function BoothCoaches({ s, ids, coaches, presence, coached, send, onRoster, gameId, real }) {
  const set = async (id, mode) => { await keyPlaySwitch(gameId, id, mode).catch(() => null); send('keyRefresh'); };
  return ['away', 'home'].map((side) => {
    const t = getTeam(ids[side]), human = coached.includes(t.id), p = presence[t.id], w = s.who?.[t.id];
    return (
      <div key={side} className="bc" style={{ '--tc': t.color }}>
        <img src={t.logo} alt="" /><p><b>{t.name}</b><small>{coaches?.[t.id]?.name ? `Coach ${coaches[t.id].name}. ` : ''}{human ? <span className={p?.online ? 'on' : ''}>{p?.username || 'His coach'} is {p?.online ? 'online' : `offline, ${ago(p?.lastSeen)}`}</span> : 'A bot runs this team'}</small></p>
        <button type="button" onClick={() => onRoster(t.id)}>Roster</button>
        {real && human && <div className="bc-key"><OfficeChoice label="Key plays" value={w?.switch || 'auto'} options={[['auto', 'Auto'], ['on', 'On'], ['off', 'Off']]} onChange={(m) => set(t.id, m)} disabled={!w} /><small>{why(w)}</small></div>}
      </div>
    );
  });
}
