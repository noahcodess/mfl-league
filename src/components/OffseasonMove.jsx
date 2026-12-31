import React, { useState } from 'react';
import { OFFSEASON_STEPS, HISTORY_STEP } from '../lib/offseasonSteps.js';
import Ask from './Ask.jsx';
import FaRoundCard from './FaRoundCard.jsx';
import { currentSeason, offseasonStep, FA_WINDOW } from '../data/teams.js';
import { inSandbox } from '../data/sandbox.js';
import UndoStep from './UndoStep.jsx';
import { advanceOffseason } from '../data/leagueEngine.js';
import { previewStep } from '../lib/stepPreview.js';
import { useDraftLive } from '../data/draftRoom.js';
import DraftStep from './DraftStep.jsx';
import StepLock from './StepLock.jsx';
import { useNextStep } from '../data/nextStep.js';
import { links } from '../lib/router.js';
import { faRound, faRounds } from '../data/freeAgency.js';

// Commissioner's Desk → Overview, in the offseason: the one button that moves the league to its next step (with what it will do), and Undo. Free agency adds its
// rounds and the draft first. The button stays locked until what this step needs is done (StepLock), and Birthday & Farewell only starts from its own ceremony on the Live tab.
export default function OffseasonMove({ canControl, reload }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const [version, setVersion] = useState(0);
  const draft = useDraftLive(version);
  const step = offseasonStep(), fa = step === FA_WINDOW, rounds = fa && faRound() < faRounds() && !draft?.status, picks = draft?.status !== 'done', pre = step === 4;
  const hist = step === -1;   // right after the Craft Bowl: History updates, then the next season starts
  const [name, help] = hist ? HISTORY_STEP : OFFSEASON_STEPS[step] || [];
  const preview = hist ? { text: `Running it starts Season ${currentSeason() + 1}: Birthday & Farewell is next.`, list: [] } : previewStep(step);

  const block = useNextStep(currentSeason(), `${step}|${version}|${draft?.status}|${faRound()}`), stuck = !canControl || busy || block === undefined || !!block;

  const go = async () => {
    setBusy(true);
    try {
      const r = await advanceOffseason(step);
      setNote({ ok: true, text: `${r.step} done (${r.affected} affected).` });
      await reload();
    } catch (e) {
      setNote({ ok: false, text: e.message });
    }
    setBusy(false);
    setConfirm(false);
  };

  const refresh = async () => { setVersion((v) => v + 1); await reload(); };
  const label = !fa ? (hist ? 'Start the next season' : pre ? 'Start the season' : `Run ${name}`) : 'Go to the preseason';

  return (
    <>
      {note && <p className={note.ok ? 'dk-ok' : 'ofc-err'}>{note.text}</p>}
      {fa && <FaRoundCard canControl={canControl} onDone={refresh} />}
      <div className={`ofc-now dk-now${rounds ? '' : ' hot'}`}>
        <div>
          <span className="ofc-kick">{pre ? 'Preseason' : 'Offseason'}, {hist ? 'last season is over' : `step ${step + 1} of ${OFFSEASON_STEPS.length}`}{inSandbox() ? ', TEST mode' : ''}</span>
          <h3>{pre ? 'Next: Week 1' : `Next: ${name}`}</h3>
          <p>{!fa ? (pre ? 'Preseason ends and the regular season begins.' : preview.text || help) : rounds ? 'Comes after the free agency rounds.' : picks ? 'Hold the draft first, then come back here to go on to the preseason.' : 'Free agency closes: bots fill their empty roster spots and unanswered offers run out.'}</p>
          {fa && !rounds && <DraftStep canControl={canControl} status={draft?.status} opened={draft?.open} onChange={() => setVersion((v) => v + 1)} />}
          {preview.list.length > 0 && <details className="dk-list"><summary>See all {preview.list.length}</summary><ul>{preview.list.map((p) => <li key={p.id}>{p.name} <small>{p.position}, {p.age}</small></li>)}</ul></details>}
        </div>
        <div className="ofc-acts">
          {!hist && canControl && <UndoStep canControl={canControl} at={step} onDone={refresh} />}
          {step === 0 ? <a className="ofc-main" href={links.live}>Go to the ceremony</a>
            : <button type="button" className="ofc-main" disabled={stuck} onClick={() => setConfirm(true)}>{label}</button>}
        </div>
      </div>
      {block && !['rounds', 'draft'].includes(block.key) && <StepLock block={block} main={block.key !== 'deals'} />}
      {confirm && (
        <Ask title={`${label}?`} tone="go" yes={label} busyText="Moving the league..." busy={busy} onYes={go} onClose={() => setConfirm(false)}>
          <p>{preview.text}</p>
          <p>{inSandbox() ? 'You\'re in TEST mode, so it all goes back when you leave.' : 'This is the real league, and every coach sees it right away. You can undo it after.'}</p>
        </Ask>
      )}
    </>
  );
}
