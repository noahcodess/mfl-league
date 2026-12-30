import React, { useMemo, useState } from 'react';
import Ask from './Ask.jsx';
import Modal from './Modal.jsx';
import { AskGame } from './AskArt.jsx';
import Gamecast from './Gamecast.jsx';
import { simGameNow, playOfficial } from '../data/gameResults.js';
import { isRealGame, flipKickoff, finalText } from '../data/gameState.js';
import { loadLineups } from '../data/gameLineups.js';

// Commissioner: Quick sim, under Start game. Warns first, then the exact same engine run a watched game uses (kickoff seed,
// coin flip, momentum, everything) plays it in a second or two and saves it as final: score, records and every stat.
// The final score pops in with the box score, scoring plays and play-by-play. gate: the "finish last week first" check.
export default function QuickSimButton({ game, home, away, gate }) {
  const [step, setStep] = useState(0), [result, setResult] = useState(null), [err, setErr] = useState('');
  const run = async () => {
    setStep(2); setErr('');
    try {
      const sample = async () => { const [h, a] = await loadLineups([home.id, away.id]), l = { home: h, away: a }; return { lineups: l, result: playOfficial(l, home.id, away.id, { ...flipKickoff(game), seed: Math.floor(Math.random() * 1e9) }, false) }; };
      const [out] = await Promise.all([isRealGame(game.id) ? simGameNow(game.id, home.id, away.id, 'quick', game) : sample(), new Promise((r) => setTimeout(r, 1200))]);
      setResult({ lineups: out.lineups, game: out.result }); setStep(3);
    } catch (e) { setErr(e.message); setStep(1); }
  };
  const names = useMemo(() => {
    const out = {}; if (!result) return out;
    for (const side of ['home', 'away']) { result.lineups[side].all.forEach((p) => { out[p.id] = { ...p, side }; }); ['kickoff', 'punt'].forEach((u) => { const k = result.lineups[side].kickTeams[u].players[0]; out[k.id] = { ...k, side }; }); }
    return out;
  }, [result]);
  const close = () => { setStep(0); setResult(null); }, g = result?.game, won = g && (g.score.home > g.score.away ? home : away);
  return (
    <>
      <button className="btn ghost gp-quick" onClick={() => (gate ? gate(() => setStep(1)) : setStep(1))}>⚡ Quick sim</button>
      {step === 1 && (
        <Ask title="Quick sim this game?" art={<AskGame away={away} home={home} />} yes="Sim it" err={err} onYes={run} onClose={() => setStep(0)}>
          <p>It plays out in a few seconds with nobody watching, so there are no key plays for coaches.</p>
          <p>{game.kind === 'preseason' ? "It's preseason, so nothing counts. You still get a score and a stat sheet." : 'The result is final as soon as it\'s done.'}</p>
        </Ask>
      )}
      {step === 2 && (
        <Modal className="ask"><AskGame away={away} home={home} /><div className="ask-say" role="status"><h2>Playing all four quarters</h2><div className="ask-prog run"><i /></div></div></Modal>
      )}
      {step === 3 && g && (
        <Modal className="qs" labelledBy="qs-t" onClose={close}>
          <button type="button" className="modal-x" onClick={close} aria-label="Close">×</button>
          <div className="qs-final">{[[away, g.score.away], [home, g.score.home]].map(([t, n], i) => (
            <React.Fragment key={t.id}>{i > 0 && <em id="qs-t">{finalText(4 + (g.overtimes || 0))}</em>}<div className={`qs-side${won === t ? ' won' : ''}`} style={{ '--tc': t.color }}><img src={t.logo} alt="" /><span>{t.name}</span><b>{n}</b></div></React.Fragment>))}</div>
          <div className="qs-body"><Gamecast game={g} teams={{ home, away }} names={names} finished /></div>
        </Modal>
      )}
    </>
  );
}
