import React, { useState } from 'react';
import GameIntro from '../components/GameIntro.jsx';
import KickoffClock, { useNow } from '../components/KickoffClock.jsx';
import StartGameButton from '../components/StartGameButton.jsx';
import QuickSimButton from '../components/QuickSimButton.jsx';
import Ask from '../components/Ask.jsx';
import FullScreenAsk from '../components/FullScreenAsk.jsx';
import useFullScreen from '../components/useFullScreen.js';
import GameFinal from '../components/GameFinal.jsx';
import GameStars from '../components/GameStars.jsx';
import FinalHandoff from '../components/FinalHandoff.jsx';
import { useWeekGate } from '../components/WeekGate.jsx';
import { unfinalizeGame } from '../data/gameResults.js';
import { openGameBooth } from '../lib/windows.js';
import { useGame, useRivals, isRivalry } from '../data/liveSeason.js';
import { useGameState, isRealGame, startGame, flipKickoff, PREGAME, clockText, quarterText, finalText } from '../data/gameState.js';
import { useStadiums } from '../data/stadiums.js';
import { getTeam, isTestMode, currentSeason } from '../data/teams.js';
import { broadcastFor } from '../data/broadcast.js';
import { records, recordText } from '../lib/seasonStats.js';
import { links } from '../lib/router.js';
import { brightness } from '../lib/pixels.js';
import { ConfMatch } from '../components/ConfLogo.jsx';
import { gameWhen } from '../lib/playoffRounds.js';
import { useCraftBowlPlan, logoSrc } from '../data/craftBowlPlans.js';
import { broadcastTeams } from '../data/broadcastTeams.js';

const ROOM_OPENS = 5 * 60e3;
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor(s / 60) % 60}m` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// A game's screen, for everyone: the program's logo on top, the two teams side by side, when it is (a ticking countdown inside
// 2 hours), and one button that depends on who's looking. Commissioner: Start game (plays the intro). A coach in the game:
// Enter coaching room (counts down until it opens 5 minutes before kickoff). Everyone else: watch on Discord.
// A started game that was closed is paused: its score and clock show, and the commissioner gets Resume. A final game just
// says FINAL, with the Player of the Game and the stat sheet underneath. A watched game's end-of-game show lands here.
export default function GamePage({ id, canControl, teamId }) {
  const found = useGame(id), rivals = useRivals(), stadiums = useStadiums(), now = useNow();
  const [version, setVersion] = useState(0);
  const live = useGameState(id, version);
  const [local, setLocal] = useState(null), [run, setRun] = useState(0), [kick, setKick] = useState(null), [resumeAt, setResumeAt] = useState(null), [handoff, setHandoff] = useState(null);
  const [blocked, setBlocked] = useState(false), [ask, setAsk] = useState(false), [full, goFull, leaveFull] = useFullScreen(), show = () => (full ? setRun((n) => n + 1) : setAsk(true));   // full: already there, or this device can't
  const gate = useWeekGate(found?.game || { week: 0 }, found?.season), plan = useCraftBowlPlan(currentSeason());
  if (!found) return <p className="dim">Looking for that game...</p>;
  const { game, season } = found, { home, away } = broadcastTeams(game, season), bc = broadcastFor(game, home);   // gold logos in the Craft Bowl
  const real = isRealGame(id), st = real ? live : (local || PREGAME), rec = records(season.weeks.slice(0, game.week - 1));
  const mine = [home.id, away.id].includes(teamId), at = game.startsAt ? Date.parse(game.startsAt) : null;
  const roomOpen = !real || (at && now >= at - ROOM_OPENS) || st?.status === 'live';
  const bowl = game.kind === 'craft_bowl', host = bowl && plan?.stadium ? getTeam(plan.stadium) : home;
  const final = game.status === 'final', score = (side) => (final ? game[`${side}Score`] : st?.[`${side}_score`]);
  const paused = real && !final && st?.status === 'live';
  const resume = async () => { const k = await startGame(id); setKick(k); setResumeAt(st?.play_index || 0); show(); };
  const start = async () => {
    let k; setResumeAt(null);
    if (real) { k = await startGame(id); setVersion((v) => v + 1); } else { k = flipKickoff(game); setLocal({ ...PREGAME, status: 'live', ...k, possession: k.receiving, down: 1, togo: 10, ball_on: 25 }); }
    setKick(k); show();
  };
  const team = (t, side) => (
    <div className={`gp-team ${side}${final && score(side) < score(side === 'home' ? 'away' : 'home') ? ' lost' : ''}`} style={{ '--tc': t.color, '--ta': brightness(t.accent) < 0.35 ? '#ffffff' : t.accent }}>
      <img src={t.logo} alt="" />
      <b>{t.name}</b><small>{game.kind === 'preseason' ? '' : `${recordText(rec[t.id])}, `}{side}</small>
      {(final || st?.status === 'live') && <strong className="gp-score">{score(side)}</strong>}
    </div>
  );
  return (
    <div className="mt game-page" style={{ '--tc': teamId ? getTeam(teamId)?.color : undefined }}>
      <a href={links.live} className="mt-link gp-back">Back to Live</a>
      <section className="gp-hero" style={{ '--ac': away.color, '--hc': home.color }}>
        {bowl && <img className="gp-bowl" src={logoSrc(plan?.logo) || `${import.meta.env.BASE_URL}img/craft-bowl.png`} alt="Craft Bowl" />}
        <img className="gp-net" src={bc.logo} alt={bc.title} />
        <div className="gp-match">{team(away, 'away')}
          <div className="gp-mid">{final ? <b className="gp-final">{finalText(st?.quarter)}</b> : paused ? <b className="gp-paused">Paused<small>{quarterText(st.quarter)}{st.quarter >= 5 ? '' : `, ${clockText(st.clock_left ?? 0)} left`}</small></b> : <KickoffClock startsAt={game.startsAt} status={st?.status} />}</div>
          {team(home, 'home')}</div>
        <p className="gp-where"><span>🏟️ {stadiums[host.id]?.name || host.name}</span><span>{gameWhen(game)}</span><span>{bc.title}</span><ConfMatch home={home} away={away} />{isRivalry(game, rivals) && <span className="rival-badge">⚔️ Rivalry</span>}</p>
        <div className="gp-actions">
          {canControl && paused && <button className="btn gp-start ready" onClick={() => gate.run(resume)}>▶ Resume</button>}
          {canControl && !final && !paused && <StartGameButton startsAt={game.startsAt} now={now} onStart={start} gate={gate.run} game={{ away, home }} />}
          {canControl && !final && <button className="btn ghost gp-booth" onClick={() => { if (!openGameBooth(id)) setBlocked(true); }} title="Opens your private window: drag it to your other monitor, then start the game">🎛️ Open the booth</button>}
          {canControl && !final && <QuickSimButton game={game} home={home} away={away} gate={gate.run} />}
          {canControl && final && real && isTestMode() && <button className="btn ghost small" title="Test mode only" onClick={() => unfinalizeGame(id).then(() => setVersion((v) => v + 1))}>Unplay (test)</button>}
          {mine && !final && (roomOpen ? <a className="btn gp-room" href={links.coaching(game.id)}>🎧 Enter the coaching room</a>
            : <button className="btn gp-room" disabled>🎧 Coaching room {at ? `opens in ${mmss(at - ROOM_OPENS - now)}` : 'opens 5 min before kickoff'}</button>)}
          {!canControl && !mine && !final && <span className="gp-discord">🎧 Watch the game on Discord</span>}
        </div>
      </section>
      {final && (real || import.meta.env.DEV) && <GameFinal key={version} game={game} home={home} away={away} />}
      {!final && <GameStars home={home} away={away} />}
      {gate.ui}
      {blocked && <Ask title="Your browser blocked the booth" yes="Try again" onYes={() => { if (openGameBooth(id)) setBlocked(false); }} onClose={() => setBlocked(false)}><p>It opens in its own window. Allow pop-ups for this site (there's usually an icon in the address bar), then try again.</p></Ask>}
      {ask && <FullScreenAsk away={away} home={home} onPick={(yes) => { if (yes) goFull(); setAsk(false); setRun((n) => n + 1); }} />}
      {run > 0 && <GameIntro key={run} game={game} season={season} kick={kick} st={st} resume={resumeAt} onClose={() => { leaveFull(); setRun(0); setVersion((v) => v + 1); }} onReplay={() => setRun((n) => n + 1)}
        onFinal={(d) => { setHandoff(d); setTimeout(() => { setRun(0); setVersion((v) => v + 1); }, 450); }} />}   {/* the end-of-game show lands on this page */}
      {handoff && <FinalHandoff data={handoff} onDone={() => setHandoff(null)} />}
    </div>
  );
}
