import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import CoachModal from './CoachModal.jsx';
import CoachCareer from './CoachCareer.jsx';
import Modal from './Modal.jsx';
import { useCoaches } from '../data/coaches.js';
import { useCoachMarket } from '../data/coachMarket.js';
import { getTeam } from '../data/teams.js';

// League History, Coaches: every coach's record, seasons, titles, Commissioner's Cups and playoff trips, counted from
// Season 8 and saved in History week. Tap one for his coaching profile (or just his career, if he isn't coaching anymore).
const COLS = [['w', '📊', 'Record'], ['seasons', '📅', 'Seasons'], ['titles', '🏆', 'Champions'], ['cups', '🥇', "Commish's Cup"], ['playoffs', '🏅', 'Playoffs']];

export default function HistoryCoaches({ tc, start }) {
  const coaches = useCoaches(), market = useCoachMarket(), [open, setOpen] = useState(start || null);   // start: a search result opens his profile right away
  if (!tc) return <p className="dim">Opening the coaches' records...</p>;
  if (!tc.coaches?.length) return <p className="dim">Coach records start when the first season ends on the site.</p>;
  const now = open && Object.values(coaches || {}).find((c) => c.name === open), team = now && getTeam(now.team_id), free = open && !now && market?.pool.find((c) => c.name === open);
  return (
    <div className="hft-wrap">
      <table className="hft htr hct">
        <thead><tr><th>Coach</th>{COLS.map(([k, icon, label]) => <th key={k} className="plain"><span aria-hidden="true">{icon}</span>{label}</th>)}</tr></thead>
        <tbody>{tc.coaches.map((c, i) => {
          const teams = (c.teams || []).map(getTeam).filter(Boolean);
          return (
            <tr key={c.coach} style={{ '--team': teams[0]?.color }} onClick={() => setOpen(c.coach)}>
              <td className="hft-team"><button type="button" className="hft-coach" title={`Open Coach ${c.coach}'s profile`}><span className="hft-rank">{i + 1}</span>{teams.map((t) => <TeamBadge key={t.id} team={t} size="sm" />)}<b>{c.coach}</b></button></td>
              {COLS.map(([k]) => <td key={k}>{k === 'w' ? <b>{c.w}-{c.l}</b> : <b className={c[k] ? '' : 'zero'}>{c[k] || '–'}</b>}</td>)}
            </tr>
          );
        })}</tbody>
      </table>
      {open && (now && team ? <CoachModal coach={now} team={team} start="career" onClose={() => setOpen(null)} />
        : free ? <CoachModal coach={free} role="Free agent" start="career" onClose={() => setOpen(null)} />
        : <Modal onClose={() => setOpen(null)} className="pcard" style={{ '--team': '#5b4a3c' }}><button className="modal-x" onClick={() => setOpen(null)} aria-label="Close">×</button><div className="pcard-head"><div><div className="pcard-num">Not coaching right now</div><h2>Coach {open}</h2></div></div><div className="ccard-gone"><CoachCareer name={open} /></div></Modal>)}
    </div>
  );
}
