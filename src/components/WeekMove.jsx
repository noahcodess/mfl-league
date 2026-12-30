import React, { useState } from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import UndoStep from './UndoStep.jsx';
import Modal from './Modal.jsx';
import { advanceWeek, advancePlayoffs, savedWeek } from '../data/weeks.js';
import { currentPhase, currentSeason, currentWeek, getTeams } from '../data/teams.js';
import { useSeasonGames } from '../data/games.js';
import { simGameNow } from '../data/gameResults.js';
import { weekNow, useLiveSeason } from '../data/liveSeason.js';
import { records } from '../lib/seasonStats.js';
import { playoffSeeds } from '../lib/playoffSeeds.js';
import { roundOfWeek } from '../lib/playoffRounds.js';
import { inSandbox } from '../data/sandbox.js';
import { useCeremony } from '../data/ceremony.js';
import { endSeason } from '../data/trophyCase.js';

// Commissioner's Desk → Overview, during the season: where the league is and the one button that moves it on ("Go to next week"). Moving on also runs the bots' weekly moves.
// After the award ceremony it moves the playoffs round by round (Quarterfinals, Semifinals, Craft Bowl), quick-simming any
// game left in the round first. After the Craft Bowl it ends the season: the results become official and the offseason
// opens with History updates.
export default function WeekMove({ canControl, reload }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(''), [simming, setSimming] = useState(null), [mustLock, setMustLock] = useState(false);
  const games = useSeasonGames(currentSeason()), inSeason = currentPhase() === 'regular_season', wk = weekNow(games), cer = useCeremony(currentSeason());
  const season = useLiveSeason(), cw = currentWeek(), round = inSeason ? roundOfWeek(cw) : null, nextRound = inSeason ? roundOfWeek(cw + 1) : null;
  const inPlayoffs = !!round || (inSeason && cw === 13);
  const left = inPlayoffs ? (games || []).filter((g) => round && g.kind === round.kind && g.status !== 'final')   // this round's unplayed games
    : (games || []).filter((g) => g.kind === 'regular' && g.week <= wk && g.status !== 'final');   // this week's unplayed games
  const needAwards = inSeason && wk >= 12 && cer && !cer.locked;   // past Week 12 only once the award finalists are confirmed
  const toAwards = inSeason && wk === 12 && cw <= 12, atAwards = inSeason && cw === 13;   // Week 12's button goes to the ceremony
  const seasonOver = inSeason && cw >= 16;   // Craft Bowl week: the last game of the season
  const bowlDone = seasonOver && (games || []).some((g) => g.kind === 'craft_bowl' && g.status === 'final');
  const finish = async () => { setError(''); setResult(null); const d = await endSeason(); setResult({ ended: true, ...d }); await reload?.(); };
  const goPlayoffs = async () => {   // the next round: finish this one, then set the next
    setError(''); setResult(null);
    const real = await savedWeek();
    if (real != null && real !== cw) { await reload?.(); throw new Error(`The league moved on in another window (now Week ${real}). Check it, then go again.`); }
    for (const [n, g] of left.entries()) {
      setSimming(`${n + 1}/${left.length}`);
      try { await simGameNow(g.id, g.home, g.away, 'auto', g); } catch (e) { setSimming(null); throw new Error(`Couldn't sim game ${n + 1}: ${e.message}`); }
    }
    setSimming(null);
    const seeds = cw === 13 ? Object.fromEntries(Object.entries(playoffSeeds(getTeams(), records(season.weeks))).map(([c, l]) => [c, l.map((x) => x.id)])) : null;
    const out = await advancePlayoffs(seeds);
    setResult({ playoffs: true, ...out }); await reload?.();
  };
  const go = async () => {   // quick-sim whatever is left this week, then move on
    setError(''); setResult(null);
    const real = await savedWeek();
    if (real != null && real !== Math.min(12, currentWeek() || 1)) { await reload?.(); throw new Error(`The league is on Week ${real} now (it changed in another window). Check it, then go again.`); }
    for (const [n, g] of left.entries()) {
      setSimming(`${n + 1}/${left.length}`);
      try { await simGameNow(g.id, g.home, g.away, 'auto', g); } catch (e) { setSimming(null); throw new Error(`Couldn't sim game ${n + 1}: ${e.message}`); }
    }
    setSimming(null);
    if (needAwards) { await reload?.(); setMustLock(true); return; }
    const now = await savedWeek();   // saving the week's last game already moves the league on: don't move it twice
    if (now != null && now > Math.min(12, cw || 1)) { setResult({ moved: now }); await reload?.(); return; }
    setResult(await advanceWeek()); await reload?.();
  };
  const total = (games || []).filter((g) => (round ? g.kind === round.kind : g.kind === 'regular' && g.week === wk)).length, played = Math.max(0, total - left.length);
  return (
    <>
      <div className="ofc-now hot dk-now">
        <div>
          <span className="ofc-kick">Season {currentSeason()}{inSandbox() ? ', TEST mode' : ''}</span>
          <h3>{round ? round.name : atAwards ? 'Award ceremony' : `Week ${wk}`}</h3>
          <p>{seasonOver ? (bowlDone ? 'The Craft Bowl is over. End the season to make it official, then the offseason starts.' : 'The last game of the season.') : atAwards ? 'Run the show from the Live tab, then start the playoffs.'
            : left.length ? `${played} of ${total} games played. Moving on quick sims the ${left.length === 1 ? 'one' : left.length} left.` : 'Every game is played. You can move on.'}</p>
        </div>
        <div className="ofc-acts">
        {canControl && wk === 1 && cw <= 1 && !played && <UndoStep canControl={canControl} at={wk} onDone={async () => { await reload?.(); }} />}
        {seasonOver ? <ConfirmButton className="ofc-main" label={bowlDone ? 'End the season' : 'Play the Craft Bowl first'} disabled={!canControl || !bowlDone} title={`End Season ${currentSeason()}?`} yes="End the season"
          text={`${inSandbox() ? '🧪 TEST mode. ' : ''}The season becomes official: the champion, Commissioner's Cup, conference titles and every team's record are saved to League History. The offseason starts with History updates. Every coach gets a notice.`} onConfirm={finish} />
        : inPlayoffs ? <ConfirmButton className="ofc-main" label={seasonOver ? 'Season complete' : `${atAwards ? 'Start the playoffs' : `Go to the ${nextRound.name}`}`} disabled={!canControl || seasonOver || !!simming}
          title={atAwards ? 'Start the playoffs?' : `Finish the ${round?.name}?`} yes={atAwards ? 'Start the Quarterfinals' : `Set the ${nextRound?.name}`}
          text={`${inSandbox() ? '🧪 TEST mode. ' : ''}${atAwards && cer && !cer.finished ? '⚠️ The award show hasn\'t run yet: starting the playoffs skips it. ' : ''}${left.length ? `${left.length} unplayed game${left.length === 1 ? '' : 's'} this round get${left.length === 1 ? 's' : ''} quick-simmed first (final results, no broadcast). ` : ''}${atAwards ? 'Seeds come from the final standings: 1 hosts 4 and 2 hosts 3 in each conference.' : nextRound?.kind === 'craft_bowl' ? 'The two conference champions meet in the Craft Bowl.' : 'The winners meet for each conference title, the better seed at home.'} Every coach gets a notice.`} onConfirm={goPlayoffs} />
        : needAwards && !left.length ? <button className="ofc-main" disabled={!canControl} onClick={() => setMustLock(true)}>Go to the award ceremony</button>
        : <ConfirmButton className="ofc-main" label={toAwards ? 'Go to the award ceremony' : 'Go to next week'} disabled={!canControl || !inSeason || atAwards || !!simming} title={toAwards ? 'Finish the regular season?' : `Finish Week ${wk}?`} yes={toAwards ? 'Go to the award ceremony' : 'Go to next week'}
          text={`${inSandbox() ? '🧪 TEST mode. ' : ''}${left.length ? `${left.length} unplayed game${left.length === 1 ? '' : 's'} this week get${left.length === 1 ? 's' : ''} quick-simmed first (final results, no broadcast). ` : ''}${toAwards ? 'The Live tab turns into the Award Ceremony. ' : ''}Every coach gets a notice, and the bots make their weekly moves.`} onConfirm={go} />}
        </div>
      </div>
      {simming && <p className="dk-tip">⚡ Simming the games that are left: {simming}...</p>}
        {mustLock && (
          <Modal onClose={() => setMustLock(false)} className="confirm-modal">
            <h2>🔒 Confirm the finalists first</h2>
            <p>You must confirm the award finalists before going to the award ceremony.</p>
            <div className="confirm-actions"><button className="btn ghost" onClick={() => setMustLock(false)}>Close</button><a className="btn" href="#control-awards" onClick={() => setMustLock(false)}>Go to Awards</a></div>
          </Modal>
        )}
      {error && <p className="ofc-err">{error}</p>}
        {result?.ended && <p className="week-result">✅ Season {result.season} is official. The offseason starts with History updates.</p>}
        {result?.playoffs && <p className="week-result">✅ {result.round} {result.games === 1 ? 'is' : 'are'} set: {result.games} game{result.games === 1 ? '' : 's'} on the Live tab.</p>}
        {result?.moved && <p className="week-result">✅ Week {result.moved} is here.</p>}
        {result && !result.playoffs && !result.ended && !result.moved && <p className="week-result">✅ Week {result.week} is here. Bots: {result.bots.blocks} on the block · {result.bots.deals} bot trade{result.bots.deals === 1 ? '' : 's'} · {result.bots.offers} offer{result.bots.offers === 1 ? '' : 's'} to coaches · {result.bots.filled} free agents signed.</p>}
    </>
  );
}
