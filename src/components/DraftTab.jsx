import React, { useState } from 'react';
import Switch from './Switch.jsx';
import PickList from './PickList.jsx';
import DraftBoard from './DraftBoard.jsx';
import PlayerTable from './PlayerTable.jsx';
import ProspectModal from './ProspectModal.jsx';
import PlayerModal from './PlayerModal.jsx';
import { FA_JERSEY } from './FaOfferModal.jsx';
import { getPicks, nextDraftSeason } from '../data/picks.js';
import { getAllPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { useDraftClass } from '../data/draft.js';
import { useDraftFlags } from '../data/draftFlags.js';
import { useMyScouts } from '../data/scouting.js';
import { usePotentials } from '../data/potentials.js';
import { useLeagueNumbers } from '../data/schedule.js';

// My Team → Draft: your picks, the next draft class (out once the regular season reaches the commissioner's reveal week),
// your scouts, and your watch list (any player in the league, not just prospects).

export default function DraftTab({ viewer }) {
  const season = nextDraftSeason(), myTeam = viewer.team_id;
  const [open, setOpen] = useState(null), [view, setView] = useState('class');
  const [version, setVersion] = useState(0);
  const viewerKey = `${viewer.user_id}-${myTeam}-${version}`;
  const prospects = useDraftClass(season);
  const potentials = usePotentials(viewerKey);
  const scouts = useMyScouts(viewerKey, version);
  const { flags, toggle } = useDraftFlags(myTeam);
  const nums = useLeagueNumbers(['prospect_reveal_week', 'draft_scouts_r1', 'draft_scouts_later']);
  const scouted = new Set(scouts?.scouted || []);
  const picks = getPicks(myTeam), watched = [...getAllPlayers().filter((p) => p.teamId !== myTeam), ...(prospects || [])].filter((p) => flags.has(p.id));
  const tags = (p) => (
    <>
      {scouted.has(p.id) && <span className="offer-tag">Scouted</span>}
      <span className="offer-tag dim">{p.status === 'prospect' ? 'Prospect' : p.teamId ? getTeam(p.teamId)?.code || 'Team' : 'Free agent'}</span>
      <button className="flag-btn on" title="Take off your watch list" onClick={(e) => { e.stopPropagation(); toggle(p.id); }}>👀</button>
    </>
  );
  return (
    <div className="draft-tab">
      <section className="mt-sec">
        <header><h2>Your picks</h2><p>{picks.filter((p) => p.season === season).length} in the Season {season} draft</p></header>
        <PickList picks={picks} currentSeason={season} />
      </section>
      <section className="mt-sec">
        <header><h2>Scouting</h2><p><b title={`You get ${nums?.draft_scouts_r1 ?? 2} scouts for every 1st-round pick and ${nums?.draft_scouts_later ?? 1} for every later one. A scout shows a prospect's real potential, only to you.`}>{scouts?.draft ?? 0} scout{scouts?.draft === 1 ? '' : 's'} left</b></p></header>
        <Switch label="Scouting" value={view} onChange={setView} options={[['class', 'Prospects', prospects?.length || null], ['watch', 'Watch list', watched.length]]} />
        {view === 'class' && (prospects === null ? <p className="mt-none">Loading prospects...</p> : prospects.length ? (
          <DraftBoard prospects={prospects} potentials={potentials.map} flags={flags} scouted={scouted} canFlag onFlag={toggle} onOpen={setOpen} />
        ) : <p className="mt-none">The Season {season} class comes out in Week {nums?.prospect_reveal_week ?? 2} of the regular season. You'll get a message when it does.</p>)}
        {view === 'watch' && (watched.length ? <PlayerTable players={watched} jersey={FA_JERSEY} onOpen={setOpen} potentials={potentials.map} tags={tags} />
          : <p className="mt-none">Watch any player from his card and he shows up here. Only you see this list.</p>)}
      </section>
      {open && open.status === 'prospect' && (
        <ProspectModal player={open} potential={potentials.map[open.id] ?? null} scouts={scouts} scouted={scouted.has(open.id)}
          onScouted={() => setVersion((v) => v + 1)} onClose={() => setOpen(null)}
          footer={<button className={`btn ghost${flags.has(open.id) ? ' on' : ''}`} onClick={() => toggle(open.id)}>{flags.has(open.id) ? '👀 Watching' : '👀 Watch him'}</button>} />
      )}
      {open && open.status !== 'prospect' && (
        <PlayerModal player={open} team={open.teamId ? getTeam(open.teamId) : { ...FA_JERSEY, name: 'Free agent' }} myTeamId={myTeam}
          canSeePotential={potentials.map[open.id] != null} potential={potentials.map[open.id] ?? null} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}
