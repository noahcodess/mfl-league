// The Commissioner's Desk, in the commissioner-only window style: a status line on top, the sections down the side, one open at a time. Overview is home: the league
// at a glance and the one button that moves it. Each section has its own address (#control-games), and a number next to it when something in there needs him.
import React, { useEffect, useRef } from 'react';
import DeskOverview from '../components/DeskOverview.jsx';
import DeskGames from '../components/DeskGames.jsx';
import DeskTrades from '../components/DeskTrades.jsx';
import DeskCoaches from '../components/DeskCoaches.jsx';
import DeskSettings from '../components/DeskSettings.jsx';
import TeamEditList from '../components/TeamEditList.jsx';
import PlayerEditList from '../components/PlayerEditList.jsx';
import AwardsTab from '../components/AwardsTab.jsx';
import CraftBowlList from '../components/CraftBowlList.jsx';
import { useDesk } from '../data/deskData.js';
import { useOnAir } from '../data/onAir.js';
import { currentSeason, currentPhase, phaseName } from '../data/teams.js';
import { inSandbox } from '../data/sandbox.js';
import { deskSeason } from '../lib/deskSeason.js';
import { links } from '../lib/router.js';

const SECTIONS = [['overview', '🏠', 'Overview'], ['games', '📅', 'Games'], ['trades', '🔁', 'Trades'], ['coaches', '🧢', 'Coaches'], ['teams', '🛡️', 'Teams'], ['players', '🏈', 'Players'], ['awards', '🏅', 'Awards'], ['settings', '⚙️', 'Settings']];

export default function CommissionerDeskPage({ canControl, reload, viewerKey, accountsReadOnly, testMode, section, sub }) {
  const desk = useDesk(viewerKey), at = SECTIONS.some(([k]) => k === section) ? section : 'overview', test = inSandbox();
  const on = desk.coached.filter((id) => desk.presence[id]?.online).length, live = useOnAir().games.length, p = { canControl, reload, desk, sub };
  const rail = useRef(null), names = deskSeason();   // Games and Trades are called what they are at this time of year
  useEffect(() => { const on = rail.current?.querySelector('.on'); if (on) rail.current.scrollLeft = on.offsetLeft - (rail.current.clientWidth - on.offsetWidth) / 2; }, [at]);   // phones: keep the open section in view
  return (
    <div className="ofc dk">
      <div className="ofc-bar">
        <div className="dk-title"><b>Commissioner's Desk</b></div>
        <div><small>Season {currentSeason()}</small><b>{phaseName()}</b></div>
        {currentPhase() === 'regular_season' && <div className={`ofc-state${live ? ' live' : ''}`}><i /><b>{live ? `${live} game${live === 1 ? '' : 's'} on now` : 'No game on'}</b></div>}
        <a className={`ofc-state${on ? ' done' : ''}`} href={links.desk('coaches')}><i /><b>{on} coach{on === 1 ? '' : 'es'} online</b></a>
        <div className="dk-key"><b>{!canControl ? 'View only' : testMode ? 'No key needed for now' : 'Key unlocked'}</b></div>
        {test && <a className="dk-test" href={links.desk('test')}><b>TEST mode is on</b></a>}
      </div>
      <nav className="dk-rail" ref={rail} aria-label="Commissioner's Desk">{SECTIONS.map(([k, icon, label]) => <a key={k} href={k === 'overview' ? links.control : links.desk(k)} className={k === at ? 'on' : ''} aria-current={k === at ? 'page' : undefined}><i>{icon}</i><b>{names[k] && k !== 'settings' ? names[k] : label}</b>{desk.counts[k] > 0 && <em>{desk.counts[k]}</em>}</a>)}</nav>
      <main className="dk-main" key={at + (sub || '')}>
        {!canControl && <p className="dk-view">You can look around, but only the commissioner can change things, with his key.</p>}
        {at === 'overview' && <DeskOverview {...p} />}
        {at === 'games' && <DeskGames {...p} />}
        {at === 'trades' && <DeskTrades {...p} viewerKey={viewerKey} />}
        {at === 'coaches' && <DeskCoaches {...p} readOnly={accountsReadOnly} />}
        {at === 'teams' && <TeamEditList {...p} />}
        {at === 'players' && <PlayerEditList {...p} />}
        {at === 'awards' && <><AwardsTab canControl={canControl} /><CraftBowlList canControl={canControl} /></>}
        {at === 'settings' && <DeskSettings {...p} />}
      </main>
    </div>
  );
}
