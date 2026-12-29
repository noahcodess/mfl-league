import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import NetStinger from './NetStinger.jsx';
import IntroOpen from './IntroOpen.jsx';
import IntroMatchup from './IntroMatchup.jsx';
import IntroPlayer from './IntroPlayer.jsx';
import IntroTape from './IntroTape.jsx';
import IntroCrowd from './IntroCrowd.jsx';
import LiveGame from './LiveGame.jsx';
import { getTeam, currentSeason } from '../data/teams.js';
import { useCraftBowlPlan } from '../data/craftBowlPlans.js';
import { getPlayers } from '../data/players.js';
import { broadcastFor } from '../data/broadcast.js';
import { useGameKits } from '../data/gameKits.js';
import { loadLineups } from '../data/gameLineups.js';
import { useStadiums } from '../data/stadiums.js';
import { useGameCrowd } from '../data/gameCrowd.js';
import { playerSpotlight, gameWeather } from '../lib/introFacts.js';
import { records } from '../lib/seasonStats.js';
import { teamStats } from '../lib/teamRanks.js';
import { STING_MID } from '../lib/pixelSwarm.js';
import { useBroadcastTeams } from '../data/broadcastTeams.js';

// Day games (~20s): transition, network logo, the two teams with three players each, transition, the crowd, then the program's
// transition cuts straight into the opening kickoff (the camera pushes in and the scorebug builds in as the ball is kicked).
// Primetime (~34s) adds the player to watch and a tale of the tape. Every shot fades out before the next one. [shot, how long in ms]
const DAY = [['sting'], ['open', 5000], ['matchup', 8600], ['sting'], ['crowd', 5000], ['sting'], ['game']];
const PRIME = [['sting'], ['open', 5500], ['matchup', 8800], ['player', 6800], ['tape', 7000], ['sting'], ['crowd', 5000], ['sting'], ['game']];
const FADE = 450;

// The full-screen broadcast: the intro, then straight into the game from the opening kickoff (Skip intro jumps there).
// resume: a paused game's play number; skips the intro and picks up on that play.
// kick: { receiving, home_dir } from the kickoff coin flip. st: the live game state (for the scorebug). onFinal(data): the
// end-of-game show handing off to the game page.
export default function GameIntro({ game, season, kick, st, resume: resumeAt = null, onClose, onReplay, onFinal }) {
  const resume = import.meta.env.DEV && /devfinal/.test(window.location.search) ? 9999 : resumeAt;   // dev: start on the last play (to see the end-of-game show)
  const { home, away } = useBroadcastTeams(game, season), bc = broadcastFor(game, home);   // seeds in the playoffs, gold logos in the Craft Bowl
  const plan = useCraftBowlPlan(currentSeason()), host = game.kind === 'craft_bowl' && plan?.stadium ? plan.stadium : home.id;   // the Craft Bowl is at its host stadium
  const kits = useGameKits(home, away, game), stadium = useStadiums()[host], att = useGameCrowd(game);
  const before = useMemo(() => season.weeks.slice(0, game.week - 1), [season, game.week]);
  const rec = useMemo(() => records(before), [before]);
  const stats = useMemo(() => teamStats(before), [before]);
  const spot = useMemo(() => playerSpotlight(game, season, getPlayers), [game, season]);
  const weather = useMemo(() => gameWeather(game, bc.prime), [game, bc.prime]);
  useEffect(() => { loadLineups([home.id, away.id]).catch(() => {}); }, [home.id, away.id]);   // get the starters ready during the intro
  const steps = useMemo(() => (resume != null ? [['game']] : (bc.prime ? PRIME : DAY).filter(([s]) => s !== 'player' || spot)), [bc.prime, spot, resume]);
  const [i, setI] = useState(0), [scene, setScene] = useState(null), [leaving, setLeaving] = useState(false), [sting, setSting] = useState(0);
  useEffect(() => {
    const [s, dur] = steps[i] || [];
    if (!s) return undefined;
    if (s === 'sting') { setSting((n) => n + 1); const t = setTimeout(() => setI(i + 1), STING_MID); return () => clearTimeout(t); }
    setScene(s); setLeaving(false);
    if (!dur) return undefined;
    const next = steps[i + 1]?.[0], fades = next && next !== 'sting';
    const a = fades ? setTimeout(() => setLeaving(true), dur - FADE) : null, b = setTimeout(() => setI(i + 1), dur);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [i, steps]);
  useEffect(() => { const k = (e) => e.key === 'Escape' && scene !== 'game' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose, scene]);   // once it's kicked off, a stray Esc never shuts the game
  const spotTeam = spot && getTeam(spot.teamId);
  return createPortal(
    <div className="intro-overlay">
      <div className={`intro-screen net-${bc.net.key}${bc.prime ? ` prime show-${bc.show.key}` : ' day'}`}>
        <div className={`scene-wrap${leaving ? ' leaving' : ''}`} key={scene}>
          {scene === 'open' && <IntroOpen bc={bc} game={game} home={home} away={away} />}
          {scene === 'matchup' && <IntroMatchup bc={bc} game={game} home={home} away={away} kits={kits} rec={rec} stadium={stadium} />}
          {scene === 'player' && spot && <IntroPlayer bc={bc} spot={spot} team={spotTeam} kit={spotTeam.id === home.id ? kits?.home : kits?.away} />}
          {scene === 'tape' && <IntroTape home={home} away={away} rec={rec} stats={stats} />}
          {scene === 'crowd' && <IntroCrowd bc={bc} home={home} stadium={stadium} weather={weather} gameId={game.id} dress={kits?.fans} theme={kits?.fans ? kits.home.name : ''} att={att} />}
          {scene === 'game' && <LiveGame game={game} home={home} away={away} kick={kick} resume={resume || 0} st={st} rec={rec} season={season} onFinal={onFinal} />}
        </div>
        {sting > 0 && <NetStinger key={sting} net={bc.net} onDone={() => setSting(0)} />}
        {scene !== 'game' && <button className="intro-skip" onClick={() => setI(steps.length - 1)}>Skip intro ⏭</button>}
        <button className="intro-close" onClick={onClose} aria-label="Close">✕</button>
      </div>
    </div>,
    document.body,
  );
}
