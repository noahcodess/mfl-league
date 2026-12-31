// The Commissioner's Desk → Settings → TEST mode: jump to any later spot in this season or the next two. He picks the season and the spot, it asks once, then shows how far along it is, with a Stop button.
import React, { useRef, useState } from 'react';
import Ask from './Ask.jsx';
import Menu from './Menu.jsx';
import { Football } from './LoadingScreen.jsx';
import { leagueSpot, simTo } from '../data/testSim.js';
import { inSandbox } from '../data/sandbox.js';
import { ahead, spotName } from '../lib/simTimeline.js';

export default function SimTo({ reload }) {
  const now = leagueSpot(), seasons = [0, 1, 2].map((n) => now.season + n).filter((s) => ahead(now, s).length), [pick, setPick] = useState(null), [ask, setAsk] = useState(false), [run, setRun] = useState(null), stop = useRef(false);
  const season = pick && seasons.includes(pick.season) ? pick.season : seasons[0], spots = ahead(now, season), key = spots.some(([k]) => k === pick?.key) ? pick.key : spots[0][0], on = inSandbox();
  const go = async () => {
    setAsk(false); stop.current = false; setRun({ text: 'Getting ready', at: 0 });
    try { const end = await simTo({ season, key }, (text, at) => setRun((r) => ({ ...r, text, at })), () => stop.current); setRun({ done: end, stopped: stop.current }); } catch (e) { setRun({ err: e.message }); }
    await reload?.();
  };
  return (
    <section className="simto">
      <div><h3>Sim to</h3><p>Now: Season {now.season}, {spotName(now.key)}. Everything in between really gets played: signings, the draft, every game, awards and playoffs.</p></div>
      <div className="simto-pick">
        <Menu label="Season" value={season} options={seasons.map((s) => ({ value: s, label: `Season ${s}` }))} onPick={(v) => setPick({ season: Number(v), key })} />
        <Menu label="Where to" value={key} options={spots.map(([value, label]) => ({ value, label }))} onPick={(v) => setPick({ season, key: v })} />
        <button type="button" className="ofc-main" onClick={() => setAsk(true)}>Sim there</button>
      </div>
      {ask && <Ask title={`Sim to Season ${season}, ${spotName(key)}?`} tone="go" yes="Start the sim" onYes={go} onClose={() => setAsk(false)}><p>{on ? 'You\'re in TEST mode, so it all goes back when you leave.' : 'TEST mode turns on first. The real league is saved and comes back when you leave.'}</p><p>Keep this page open while it runs. You can stop it any time and stay where it got to.</p></Ask>}
      {run && !run.done && !run.err && (
        <Ask title={run.stopping ? 'Stopping after this one' : `Simming to Season ${season}, ${spotName(key)}`} no={null} yes={run.stopping ? 'Stopping...' : 'Stop here'} busyText="Stopping..." busy={!!run.stopping} onYes={() => { stop.current = true; setRun((r) => ({ ...r, stopping: true })); }}>
          <div className="simto-run"><Football small /><b role="status">{run.text}</b><i><u style={{ width: `${Math.round(Math.max(0.02, Math.min(1, run.at || 0)) * 100)}%` }} /></i></div>
        </Ask>
      )}
      {run?.err && <Ask title="The sim stopped" no={null} yes="OK" onYes={() => setRun(null)} onClose={() => setRun(null)} err={run.err}><p>You're still in TEST mode, so nothing real changed. You can sim again from here or leave TEST mode.</p></Ask>}
      {run?.done && <Ask title={`You're at Season ${run.done.season}, ${spotName(run.done.key)}`} no={null} yes="OK" onYes={() => setRun(null)} onClose={() => setRun(null)}><p>{run.stopped ? 'Stopped where you asked.' : 'All done.'} Leave TEST mode any time to put the real league back.</p></Ask>}
    </section>
  );
}
