import React, { useEffect, useRef, useState } from 'react';
import Modal from '../components/Modal.jsx';
import Tabs from '../components/Tabs.jsx';
import TeamPage from './TeamPage.jsx';
import { OfficePanel } from '../components/OfficeKit.jsx';
import BoothBar from '../components/BoothBar.jsx';
import BoothSay from '../components/BoothSay.jsx';
import BoothDeck from '../components/BoothDeck.jsx';
import BoothNext from '../components/BoothNext.jsx';
import BoothCoaches from '../components/BoothCoaches.jsx';
import BoothPlayers from '../components/BoothPlayers.jsx';
import useBoothFeed from '../components/useBoothFeed.js';
import { useGame } from '../data/liveSeason.js';
import { useCoachPresence } from '../data/presence.js';
import { useCoaches } from '../data/coaches.js';
import { useCoachedTeams } from '../data/coached.js';
import { isRealGame } from '../data/gameState.js';
import { KEY_DEMO } from '../data/keyPlayDemo.js';
import { keepBoothSpot } from '../lib/windows.js';

// Commissioner Window: Broadcast Booth. His second monitor while the game is screen-shared, made for the bottom third of a monitor turned on its side: the score
// and clocks, something to say out loud, and a deck of big buttons. It drives the broadcast in the main window, and never shows how a play turns out before
// everybody watching has seen it.
export default function GameBoothPage({ id, viewer }) {
  const [roster, setRoster] = useState(null), found = useGame(id), kept = useRef(null), feed = useBoothFeed(id), presence = useCoachPresence(true), coaches = useCoaches(), coached = useCoachedTeams();
  if (found) kept.current = found;   // a reload of the schedule never blanks it
  useEffect(() => { document.title = 'Broadcast Booth'; const t = setInterval(keepBoothSpot, 3000); window.addEventListener('pagehide', keepBoothSpot); return () => { clearInterval(t); window.removeEventListener('pagehide', keepBoothSpot); }; }, []);
  const game = kept.current?.game; if (!game) return <div className="ofc"><p className="ofc-none">Loading the game...</p></div>;
  const ids = { home: game.home, away: game.away }, s = feed.state, real = isRealGame(id) || KEY_DEMO;
  return (
    <div className="ofc ofc-booth">
      <BoothBar s={s} ids={ids} link={feed.link} onRoster={setRoster} />
      {!s ? <Waiting ok={feed.supported} /> : <>
        <BoothSay s={s} ids={ids} send={feed.send} />
        <OfficePanel area="side" scroll>
          <BoothNext s={s} ids={ids} send={feed.send} />
          <Tabs look="line" tabs={[{ key: 'players', label: 'Players', render: () => <BoothPlayers roster={feed.roster} stats={feed.stats} ids={ids} send={feed.send} /> },
            { key: 'coaches', label: 'Coaches', render: () => <BoothCoaches s={s} ids={ids} coaches={coaches} presence={presence} coached={coached} send={feed.send} onRoster={setRoster} gameId={id} real={real} /> }]} />
        </OfficePanel>
        <BoothDeck s={s} ids={ids} send={feed.send} />
      </>}
      {roster && <Modal className="booth-roster" onClose={() => setRoster(null)}><button type="button" className="ofc-btn booth-x" onClick={() => setRoster(null)}>Close</button><div onClickCapture={(e) => { if (e.target.closest('a[href^="#"]')) e.preventDefault(); }}><TeamPage teamId={roster} viewer={viewer} rosterOnly /></div></Modal>}   {/* no link in there can take this window off the game */}
    </div>
  );
}

const Waiting = ({ ok }) => (
  <section className="booth-wait">
    <h2>{ok ? 'Waiting for the game' : "This browser can't link windows"}</h2>
    <p>{ok ? 'Start or resume it in the main window: the game page, then Start game. This window links up by itself the moment the first kickoff is on, as long as both are open in the same browser.' : 'Use Chrome, Edge or Firefox.'}</p>
  </section>
);
