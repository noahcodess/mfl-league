import React, { useEffect, useState } from 'react';
import { OfficePanel } from '../components/OfficeKit.jsx';
import DraftDeskNow from '../components/DraftDeskNow.jsx';
import DraftDeskAuto from '../components/DraftDeskAuto.jsx';
import CommishBoard from '../components/CommishBoard.jsx';
import CommishPickModal from '../components/CommishPickModal.jsx';
import CommishTrades from '../components/CommishTrades.jsx';
import DraftNextBar from '../components/DraftNextBar.jsx';
import DraftResults from '../components/DraftResults.jsx';
import Tabs from '../components/Tabs.jsx';
import TeamBadge from '../components/TeamBadge.jsx';
import { useDraftClass } from '../data/draft.js';
import { useDraftRoom } from '../data/draftRoom.js';
import { useDraftIntel } from '../data/draftIntel.js';
import { useDeskBeacon } from '../data/deskWindow.js';
import { useCoachPresence } from '../data/presence.js';
import { usePotentials } from '../data/potentials.js';
import { useSchedule } from '../data/schedule.js';
import { useTrades } from '../data/trades.js';
import { pickFor } from '../data/draftActions.js';
import { currentSeason, getTeam } from '../data/teams.js';
import { useNow, readDraft, clockText } from '../lib/draftClock.js';
import { WINDOWS, openWindow } from '../lib/windows.js';

const STATE = { pre: 'Not started', live: 'Live', paused: 'Paused', done: 'Finished' };

// The Commissioner Window for the draft, for his second monitor while the show is shared: one status line, the one thing that needs him now, what runs by itself, and
// what nobody else can see (the pick before it's announced, every potential, who scouted and who's watching whom, trades).
export default function DraftDeskPage({ viewer }) {
  const season = currentSeason(), [target, setTarget] = useState(null), [choosing, setChoosing] = useState(false);
  useEffect(() => { document.title = WINDOWS.draftDesk.title; }, []);
  useDeskBeacon();
  const draft = useDraftRoom(season), now = useNow(draft.offset), info = readDraft(draft, now), all = useDraftClass(season);
  const potentials = usePotentials(`${viewer.user_id}-desk-${draft.picks?.length || 0}`), intel = useDraftIntel(season, true), presence = useCoachPresence(true);
  const draftAt = useSchedule(season)?.find((r) => r.kind === 'draft')?.at || null, offers = (useTrades('commish') || []).filter((t) => t.status === 'pending').length;
  if (!all || !draft.loaded) return <div className="ofc"><p className="ofc-none">Loading...</p></div>;
  const taken = new Set([...(draft.picks || []).map((p) => p.player_id || p.player?.id), draft.pending?.player_id || draft.pending?.player?.id]), prospects = all.filter((p) => !taken.has(p.id));
  const slot = info.current, team = slot && getTeam(slot.team_id), on = info.phase === 'live' || info.phase === 'paused', bot = draft.room?.bot_pick_at, close = () => { setTarget(null); setChoosing(false); };
  return (
    <div className="ofc ofc-draft">
      <header className="ofc-bar">
        <span className={`ofc-state ${info.phase}`}><i /><b>{STATE[info.phase]}</b></span>
        <span><small>Season {season} draft</small><b>{on ? `Pick ${slot?.pick_no ?? '-'} of ${info.total}` : `${info.total} picks`}</b></span>
        {on && team && <span className="ofc-team"><TeamBadge team={team} size="sm" /><span><small>Round {slot.round}, pick {slot.slot}</small><b>{team.name}</b></span></span>}
        {on && <span className={`ofc-clock${info.pickState === 'clock' && info.left <= 30 ? ' low' : ''}`}><b>{info.pickState === 'clock' ? clockText(info.left) : 'Pick in'}</b></span>}
        <span className="ofc-people"><small>Coaches</small><b>{draft.coached?.length ? draft.coached.map((id) => <i key={id} className={presence?.[id]?.online ? 'on' : ''} title={presence?.[id]?.username || ''}>{getTeam(id)?.code}</i>) : 'None'}</b></span>
        <button type="button" onClick={() => openWindow('draftStage')}>Open the show</button>
      </header>
      <OfficePanel area="now" title="Right now"><DraftDeskNow season={season} info={info} draftAt={draftAt} potentials={potentials.map} presence={presence} coached={draft.coached} botIn={bot ? Math.max(0, Math.ceil((Date.parse(bot) - now) / 1000)) : null} onChange={draft.refresh} onChoose={() => setChoosing(true)} />{info.upNext.length > 0 && <><h2 className="ofc-sub">Up next</h2><DraftNextBar slots={info.upNext.slice(0, 5)} presence={presence} /></>}</OfficePanel>
      <OfficePanel area="auto" title="Runs by itself"><DraftDeskAuto /></OfficePanel>
      <OfficePanel area="board" title="Secret board" note={`${prospects.length} left`} scroll><CommishBoard prospects={prospects} potentials={potentials.map} intel={intel} canPick={!!slot && on && !draft.pending} onPickFor={setTarget} /></OfficePanel>
      <OfficePanel area="side" scroll>
        <Tabs look="line" tabs={[{ key: 'picks', label: 'Picks', render: () => <DraftResults slots={draft.slots || []} picks={draft.picks || []} onPickNo={on ? slot?.pick_no : null} /> },
          { key: 'trades', label: 'Trades', count: offers, render: () => <div className="mt"><CommishTrades canControl compact /></div> }]} />
      </OfficePanel>
      {(target || choosing) && team && <CommishPickModal team={team} prospects={prospects} initial={target} onClose={close} onPick={async (pl) => { await pickFor(pl.id); close(); draft.refresh(); }} />}
    </div>
  );
}
