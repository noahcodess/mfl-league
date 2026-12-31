// The Awards tab's ceremony box: set the show's date, and confirm every award's 3 finalists (two short warnings first,
// since it can't be undone; it has to happen before the league goes past Week 12). Start show comes with the show itself.
import React, { useState } from 'react';
import Ask from './Ask.jsx';
import { AWARDS } from '../lib/awardRank.js';
import { lockFinalists, setShowDate, showStep } from '../data/ceremony.js';
import { inSandbox } from '../data/sandbox.js';
import { links } from '../lib/router.js';

const local = (iso) => { if (!iso) return ''; const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

// state: from useCeremony. lists: award key -> list. due: Week 12 is done, so confirming is what's holding up the league.
export default function CeremonyDesk({ season, state, lists, canControl, due, reload }) {
  const [step, setStep] = useState(0), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const short = AWARDS.filter((a) => { const n = (lists[a.key] || []).length; return n > 0 && n < 3; });   // empty = not given this season
  const empty = AWARDS.filter((a) => !(lists[a.key] || []).length), noOne = empty.map((a) => a.name).join(', ');
  const act = async (fn) => { setBusy(true); setErr(''); try { await fn(); await reload(); setStep(0); } catch (e) { setErr(e.message); } finally { setBusy(false); } };
  if (!state) return null;
  return (
    <section className={`aw-cer${due && !state.locked ? ' due' : ''}`}>
      <h3>Award ceremony</h3>
      <div className="aw-cer-row">
        <label>Show date <input type="datetime-local" defaultValue={local(state.show_at)} disabled={!canControl || state.started}
          onChange={(e) => e.target.value && setShowDate(season, new Date(e.target.value).toISOString()).then(reload).catch((x) => setErr(x.message))} /></label>
        <span className="dim">{state.show_at ? 'The Live tab counts down to it.' : 'No date yet: the Live tab says "date coming soon".'}</span>
      </div>
      {state.locked
        ? <p className="aw-cer-ok">✅ Finalists confirmed and showing on the Live tab. {state.started ? (state.finished ? 'The show is over, so the playoffs can start.' : 'The show is on now.') : 'You can still change the order of each award\'s 3 (#1 wins) until the show starts, and the playoffs wait for the show.'} {!state.finished && <a href={links.live}>Go to the show</a>}</p>
        : <>
            <p className="aw-cer-warn">{due ? 'Week 12 is done. Confirm the finalists before going to the next week.' : '🔒 Opens when every Week 12 game is over, so the finalists come from the whole season. The league can\'t go past Week 12 until you confirm them.'}</p>
            <div className="aw-cer-row">
              <button className="btn" disabled={!canControl || busy || !due || short.length > 0} onClick={() => setStep(1)}>Confirm the finalists</button>
              {short.length > 0 && <span className="dim">Needs 3 finalists: {short.map((a) => a.name).join(', ')}</span>}
              {empty.length > 0 && <span className="aw-cer-warn">⚠️ No finalists: {noOne}. Nobody will win {empty.length === 1 ? 'it' : 'them'} this season.</span>}
            </div>
          </>}
      {inSandbox() && canControl && state.locked && <button className="btn small ghost" disabled={busy} onClick={() => act(() => showStep(season, 'reset'))}>🧪 Reset the ceremony (TEST only)</button>}
      {err && <p className="form-error">{err}</p>}
      {step === 1 && (
        <Ask wide title="Are these the finalists?" no="Not yet" yes="Looks right" onYes={() => setStep(2)} onClose={() => setStep(0)}>
          <p>After this, only the order of each award's three can change. First on the list wins it.</p>
          {empty.length > 0 && <p><b>{noOne}</b> {empty.length === 1 ? 'has' : 'have'} no finalists, so nobody wins {empty.length === 1 ? 'it' : 'them'} this season.</p>}
          <dl className="ask-list">{AWARDS.map((a) => <div key={a.key}><dt>{a.icon} {a.name}</dt><dd>{(lists[a.key] || []).length ? lists[a.key].slice(0, 3).map((r) => r.name).join(', ') : 'Not given this season'}</dd></div>)}</dl>
        </Ask>
      )}
      {step === 2 && (
        <Ask title="Show them to everybody?" no="Back" yes="Confirm the finalists" {...{ busy, err }} onYes={() => act(() => lockFinalists(season))} onNo={() => setStep(1)} onClose={() => setStep(0)}>
          <p>They go on the Live tab right away, in a random order so nobody can tell who won. This can't be undone.</p>
        </Ask>
      )}
    </section>
  );
}
