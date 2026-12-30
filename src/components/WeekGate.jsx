import React, { useState } from 'react';
import Ask from './Ask.jsx';
import TeamBadge from './TeamBadge.jsx';
import HoldButton from './HoldButton.jsx';
import { getTeam } from '../data/teams.js';
import { simGameNow } from '../data/gameResults.js';
import { catchUpWeeks } from '../data/weeks.js';
import { nick } from '../lib/boothTips.js';

// The games, one line each, with the score once it has one. list: [{ g, s }]
const Side = ({ id, score }) => { const t = getTeam(id); return <span><TeamBadge team={t} size="sm" />{nick(t)}{score != null && <b>{score}</b>}</span>; };
const Games = ({ list }) => <ul className="ask-games">{list.map(({ g, s }) => <li key={g.id}><small>Week {g.week}</small><Side id={g.away} score={s?.away} /><i>at</i><Side id={g.home} score={s?.home} /></li>)}</ul>;

// "Finish last week first": before a game can be played, every game from earlier weeks must be final. Two hard warnings
// (what's unplayed, then a press-and-hold), then those games are quick-simmed one by one and the original action carries on.
export function useWeekGate(game, season) {
  const [step, setStep] = useState(0), [next, setNext] = useState(null), [log, setLog] = useState([]), [err, setErr] = useState('');
  const left = season && !season.sample ? season.weeks.filter((w) => w.week < game.week).flatMap((w) => w.games).filter((g) => g.status !== 'final') : [];
  const weeks = [...new Set(left.map((g) => g.week))];
  const run = (go) => { if (!left.length) { go(); return; } setNext(() => go); setLog([]); setErr(''); setStep(1); };
  const simAll = async () => {
    setStep(3);
    for (const g of left) {
      try { const { result } = await simGameNow(g.id, g.home, g.away, 'auto', g); setLog((l) => [...l, { g, s: result.score }]); }
      catch (e) { setErr(`${getTeam(g.away)?.code} at ${getTeam(g.home)?.code}: ${e.message}`); return; }
    }
    await catchUpWeeks(game.week).catch(() => null);   // those weeks count as played: the league moves up and the bots make each week's moves
    setStep(0); next?.();
  };
  const ui = (
    <>
      {step === 1 && (
        <Ask title={weeks.length > 1 ? `Weeks ${weeks[0]}${weeks.length > 2 ? ' to ' : ' and '}${weeks[weeks.length - 1]} aren't finished` : `Week ${weeks[0]} isn't finished`} no="Go play them" yes={left.length === 1 ? 'Sim it' : 'Sim them'} onYes={() => setStep(2)} onClose={() => setStep(0)}>
          <p>Earlier weeks come first. {left.length === 1 ? 'One game has' : `${left.length} games have`} to be played before Week {game.week}.</p>
          <Games list={left.map((g) => ({ g }))} />
        </Ask>
      )}
      {step === 2 && (
        <Ask title={left.length === 1 ? 'Sim that game now?' : `Sim all ${left.length} games now?`} tone="bad" onClose={() => setStep(0)} more={<HoldButton className="ask-yes" onDone={simAll}>Hold to sim</HoldButton>}>
          <p>Nobody gets to watch {left.length === 1 ? 'it' : 'them'} or call plays, and the results are final. Records and stats can't be changed after.</p>
        </Ask>
      )}
      {step === 3 && (
        <Ask title={err ? 'It stopped' : `Simming ${Math.min(left.length, log.length + 1)} of ${left.length}`} err={err} no={null} yes="Close" off={!err} onYes={() => setStep(0)} onClose={() => err && setStep(0)}>
          <div className="ask-prog"><i style={{ width: `${(log.length / left.length) * 100}%` }} /></div>
          {log.length > 0 && <Games list={log} />}
        </Ask>
      )}
    </>
  );
  return { run, ui, blocked: left.length };
}
