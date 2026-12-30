// The Commissioner's Desk: takes the last offseason step back (the league is saved before every step). Says what it goes back to, and asks first.
import React, { useEffect, useState } from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import { undoLastStep, lastSnapshotLabel } from '../data/leagueEngine.js';

export default function UndoStep({ canControl, onDone, at }) {
  const [label, setLabel] = useState(null);
  useEffect(() => { let on = true; lastSnapshotLabel().then((l) => on && setLabel(l)).catch(() => {}); return () => { on = false; }; }, [at]);
  if (!label) return null;
  return (
    <ConfirmButton className="ofc-btn" label="Undo last step" disabled={!canControl} title="Undo the last step?" tone="bad" yes="Yes, undo"
      text={`This puts the league back to: ${label.toLowerCase()}. Anything that happened since is reversed.`} onConfirm={async () => { await undoLastStep(); await onDone(); }} />
  );
}
