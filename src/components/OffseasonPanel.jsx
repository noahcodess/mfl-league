import React, { useEffect, useState } from 'react';
import OffseasonSteps, { OFFSEASON_STEPS, HISTORY_STEP } from './OffseasonSteps.jsx';
import LeagueLog from './LeagueLog.jsx';
import Modal from './Modal.jsx';
import DealInbox from './DealInbox.jsx';
import FaRoundCard from './FaRoundCard.jsx';
import { useNegotiations } from '../data/negotiations.js';
import { currentPhase, currentSeason, offseasonStep, leagueEvents, phaseName, FA_WINDOW } from '../data/teams.js';
import { inSandbox } from '../data/sandbox.js';
import { advanceOffseason, undoLastStep, lastSnapshotLabel } from '../data/leagueEngine.js';
import { previewStep } from '../lib/stepPreview.js';
import Tabs from './Tabs.jsx';
import { useDraftLive } from '../data/draftRoom.js';
import DraftSettings from './DraftSettings.jsx';
import LeagueRules from './LeagueRules.jsx';
import DraftStep from './DraftStep.jsx';

// Commissioner's Desk → Offseason: the next step (preview, run or undo), deals waiting for approval, the league log,
// the offseason calendar, and the draft settings.
export default function OffseasonPanel({ canControl, reload, viewerKey }) {
  const [confirm, setConfirm] = useState(null); // 'run' | 'undo'
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [undoLabel, setUndoLabel] = useState(null);
  const [version, setVersion] = useState(0);
  const draft = useDraftLive(version);
  const negotiations = useNegotiations(viewerKey, version);
  const phase = currentPhase(), step = offseasonStep();
  const inOffseason = phase === 'offseason';
  const hist = step === -1;   // right after the Craft Bowl: History updates, then the next season starts
  const [name, help] = hist ? HISTORY_STEP : OFFSEASON_STEPS[step] || [];
  const preview = hist ? { text: `Running it starts Season ${currentSeason() + 1}: Birthday & Farewell is next.`, list: [] } : previewStep(step);

  useEffect(() => { if (canControl) lastSnapshotLabel().then(setUndoLabel); }, [canControl, step, phase]);

  const go = async () => {
    setBusy(true);
    try {
      const r = confirm === 'run' ? await advanceOffseason() : await undoLastStep();
      setNote({ ok: true, text: confirm === 'run' ? `${r.step} done (${r.affected} affected).` : `Undone: ${r.undone}.` });
      await reload();
    } catch (e) {
      setNote({ ok: false, text: e.message });
    }
    setBusy(false);
    setConfirm(null);
  };

  const dealsFirst = negotiations.some((n) => n.status === 'agreed');   // something to approve: it goes on top
  const deals = <DealInbox negotiations={negotiations} canControl={canControl} onDone={async () => { setVersion((v) => v + 1); await reload(); }} />;

  return (
    <div>
      {note && <div className={`notice ${note.ok ? 'good' : 'bad'}`}>{note.text}</div>}
      <Tabs tabs={[
        { key: 'steps', label: 'Steps', render: () => (
          <div className="two-col wide-left">
            <div>
              {dealsFirst && deals}
              {inOffseason && step === FA_WINDOW && <FaRoundCard canControl={canControl} onDone={async () => { setVersion((v) => v + 1); await reload(); }} />}
              {inOffseason ? (
                <section className="card next-step">
                  <h3>Up next: {name}</h3>
                  <p>{help}</p>
                  <p className="preview">{preview.text}</p>
                  {step === FA_WINDOW && <DraftStep canControl={canControl} status={draft?.status} opened={draft?.open} onChange={() => setVersion((v) => v + 1)} />}
                  {preview.list.length > 0 && (
                    <details className="preview-list"><summary>See all {preview.list.length}</summary>
                      <ul>{preview.list.map((p) => <li key={p.id}>{p.name} <span className="dim">· {p.position} · age {p.age}</span></li>)}</ul>
                    </details>
                  )}
                  <div className="step-actions">
                    <button className={`btn${step === FA_WINDOW && draft?.status !== 'done' ? ' ghost' : ''}`} disabled={!canControl || busy} onClick={() => setConfirm('run')}>{step === FA_WINDOW ? draft?.status === 'done' ? 'Done with the draft: go to training camp' : draft?.status ? 'Finish the draft now (every pick left is made for you)' : 'Skip the live draft (every pick is made for you)' : hist ? `📜 Finish History updates: start Season ${currentSeason() + 1}` : `Run ${name}`}</button>
                    {undoLabel && !hist && <button className="btn ghost" disabled={!canControl || busy} onClick={() => setConfirm('undo')}>Undo last step</button>}
                  </div>
                  {undoLabel && !hist && <p className="dim help">Undo puts the league back to: {undoLabel.toLowerCase()}.</p>}
                </section>
              ) : (
                <section className="card next-step">
                  <h3>{phaseName()}</h3>
                  <p className="dim">The offseason is over. Game weeks run from the Season tab.</p>
                  {undoLabel && <button className="btn ghost" disabled={!canControl || busy} onClick={() => setConfirm('undo')}>Undo last step</button>}
                </section>
              )}
              {!dealsFirst && deals}
              <LeagueLog events={leagueEvents()} />
            </div>
            <OffseasonSteps current={inOffseason ? step : OFFSEASON_STEPS.length + 1} title="Offseason calendar" />
          </div>
        ) },
        { key: 'draft', label: 'Draft settings', render: () => <DraftSettings canControl={canControl} /> },
        { key: 'rules', label: 'League rules', render: () => <LeagueRules canControl={canControl} /> },
      ]} />
      {confirm && (
        <Modal onClose={() => !busy && setConfirm(null)}>
          <h2>⚠️ {confirm === 'run' ? `Move the league to ${name}?` : 'Undo the last step?'}</h2>
          <p>{inSandbox() ? <span className="step-live test">🧪 TEST MODE: this resets when you leave TEST</span> : <span className="step-live real">🔴 REAL LEAGUE: this counts</span>}</p>
          <p>{confirm === 'run' ? preview.text : `This puts the league back to: ${undoLabel?.toLowerCase()}.`}</p>
          <p className="dim">{confirm === 'run' ? 'Every coach sees the change right away. You can undo it right after if something looks wrong.' : 'Anything that happened since that step is reversed.'}</p>
          <div className="modal-actions">
            <button className="btn ghost" disabled={busy} onClick={() => setConfirm(null)}>Cancel</button>
            <button className="btn" disabled={busy} onClick={go}>{busy ? 'Working...' : confirm === 'run' ? `Yes, run ${name}` : 'Yes, undo'}</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
